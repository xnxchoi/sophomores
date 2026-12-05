/*
 * Offline station PC/SC helper. Built against Apple's system PCSC.framework
 * (no third-party package). It speaks a line protocol on stdin/stdout:
 *   readers                  -> list reader names, one per line, then "END"
 *   connect <index>          -> open exclusive T=1 session with reader <index>
 *   transmit <hex>           -> send one APDU (hex), reply with response hex
 *   disconnect               -> close the session
 * It never logs APDU bodies or responses. Errors print "ERR <code>" only.
 * Build: clang -Wall -Wextra -framework PCSC -I<SDK>/usr/include -o reader-helper reader-helper.c
 */
#include <PCSC/wintypes.h>
#include <PCSC/winscard.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAX_APDU 261
#define MAX_RESPONSE 262

static SCARDCONTEXT ctx;
static SCARDHANDLE card;
static int connected = 0;

static int from_hex(const char *hex, unsigned char *out, size_t cap, size_t *len) {
    size_t n = strlen(hex);
    if (n == 0 || n % 2 != 0 || n / 2 > cap) return 0;
    for (size_t i = 0; i < n; i += 2) {
        unsigned int byte;
        if (sscanf(hex + i, "%2x", &byte) != 1) return 0;
        out[i / 2] = (unsigned char)byte;
    }
    *len = n / 2;
    return 1;
}

static void to_hex(const unsigned char *in, size_t len, char *out) {
    for (size_t i = 0; i < len; i++) sprintf(out + 2 * i, "%02X", in[i]);
    out[2 * len] = '\0';
}

static void list_readers(void) {
    DWORD len = 0;
    LONG rc = SCardListReaders(ctx, NULL, NULL, &len);
    if (rc == (LONG)SCARD_E_NO_READERS_AVAILABLE) { puts("END"); return; }
    if (rc != SCARD_S_SUCCESS) { printf("ERR %lx\n", (unsigned long)rc); return; }
    char *buf = malloc(len);
    if (!buf) { puts("ERR memory"); return; }
    rc = SCardListReaders(ctx, NULL, buf, &len);
    if (rc != SCARD_S_SUCCESS) { printf("ERR %lx\n", (unsigned long)rc); free(buf); return; }
    for (char *p = buf; *p; p += strlen(p) + 1) printf("READER %s\n", p);
    free(buf);
    puts("END");
}

static void connect_reader(int index) {
    DWORD len = 0;
    if (SCardListReaders(ctx, NULL, NULL, &len) != SCARD_S_SUCCESS) { puts("ERR list"); return; }
    char *buf = malloc(len);
    if (!buf || SCardListReaders(ctx, NULL, buf, &len) != SCARD_S_SUCCESS) { puts("ERR list"); free(buf); return; }
    char *name = buf;
    for (int i = 0; i < index && *name; i++) name += strlen(name) + 1;
    if (!*name) { puts("ERR no-such-reader"); free(buf); return; }
    DWORD proto = 0;
    LONG rc = SCardConnect(ctx, name, SCARD_SHARE_EXCLUSIVE, SCARD_PROTOCOL_T1, &card, &proto);
    free(buf);
    if (rc != SCARD_S_SUCCESS) { printf("ERR %lx\n", (unsigned long)rc); return; }
    connected = 1;
    printf("OK protocol=%lu\n", (unsigned long)proto);
}

static void transmit(const char *hex) {
    unsigned char send[MAX_APDU], recv[MAX_RESPONSE];
    size_t sendLen = 0;
    if (!connected) { puts("ERR not-connected"); return; }
    if (!from_hex(hex, send, sizeof send, &sendLen)) { puts("ERR bad-hex"); return; }
    DWORD recvLen = sizeof recv;
    LONG rc = SCardTransmit(card, SCARD_PCI_T1, send, (DWORD)sendLen, NULL, recv, &recvLen);
    if (rc != SCARD_S_SUCCESS) { printf("ERR %lx\n", (unsigned long)rc); return; }
    char *out = malloc(2 * recvLen + 1);
    if (!out) { puts("ERR memory"); return; }
    to_hex(recv, recvLen, out);
    printf("RESP %s\n", out);
    free(out);
}

int main(void) {
    if (SCardEstablishContext(SCARD_SCOPE_USER, NULL, NULL, &ctx) != SCARD_S_SUCCESS) {
        puts("ERR context");
        return 1;
    }
    char line[2 * MAX_APDU + 64];
    while (fgets(line, sizeof line, stdin)) {
        line[strcspn(line, "\r\n")] = '\0';
        if (strcmp(line, "readers") == 0) list_readers();
        else if (strncmp(line, "connect ", 8) == 0) connect_reader(atoi(line + 8));
        else if (strncmp(line, "transmit ", 9) == 0) transmit(line + 9);
        else if (strcmp(line, "disconnect") == 0) {
            if (connected) SCardDisconnect(card, SCARD_LEAVE_CARD);
            connected = 0;
            puts("OK");
        } else puts("ERR unknown-command");
        fflush(stdout);
    }
    if (connected) SCardDisconnect(card, SCARD_LEAVE_CARD);
    SCardReleaseContext(ctx);
    return 0;
}
