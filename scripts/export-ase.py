#!/usr/bin/env python3
"""
Export Sophomores Color System to Adobe Swatch Exchange (.ase) format.

This script parses `src/styles/sophomores-tailwind-v4.css` and generates
a binary `.ase` palette compatible with Adobe Illustrator, Photoshop,
InDesign, Figma (via ASE plugins), Procreate, etc.
"""

import re
import math
import struct
from pathlib import Path


def oklch_to_srgb(l_pct: float, c: float, h_deg: float) -> tuple[float, float, float]:
    """Convert OKLCH (L in %, C, h in degrees) to linear RGB then sRGB float [0.0, 1.0]."""
    l_norm = l_pct / 100.0
    h_rad = math.radians(h_deg)
    a = c * math.cos(h_rad)
    b = c * math.sin(h_rad)

    # OKLab to LMS
    l_ = l_norm + 0.3963377774 * a + 0.2158037573 * b
    m_ = l_norm - 0.1055613458 * a - 0.0638541728 * b
    s_ = l_norm - 0.0894841775 * a - 1.2914855480 * b

    # Non-linear LMS to linear LMS
    l = l_**3
    m = m_**3
    s = s_**3

    # LMS to linear sRGB
    r_lin = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s
    g_lin = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
    b_lin = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s

    # Linear sRGB to standard sRGB (gamma companding)
    def gamma(val: float) -> float:
        val = max(0.0, min(1.0, val))
        if val <= 0.0031308:
            return 12.92 * val
        return 1.055 * (val ** (1.0 / 2.4)) - 0.055

    return (
        max(0.0, min(1.0, gamma(r_lin))),
        max(0.0, min(1.0, gamma(g_lin))),
        max(0.0, min(1.0, gamma(b_lin))),
    )


def hex_to_srgb(hex_str: str) -> tuple[float, float, float]:
    """Convert hex string (#RGB or #RRGGBB) to sRGB float [0.0, 1.0]."""
    h = hex_str.lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    r = int(h[0:2], 16) / 255.0
    g = int(h[2:4], 16) / 255.0
    b = int(h[4:6], 16) / 255.0
    return r, g, b


def build_ase_file(groups: list[tuple[str, list[tuple[str, tuple[float, float, float]]]]]) -> bytes:
    """
    Encode swatches into Adobe Swatch Exchange (.ase) binary format.
    groups: list of (group_name, list of (color_name, (r, g, b)))
    """
    blocks: list[bytes] = []

    for group_name, colors in groups:
        if group_name:
            # 0xc001: Group start block
            name_u16 = (group_name + "\0").encode("utf-16-be")
            payload = struct.pack(">H", len(group_name) + 1) + name_u16
            blocks.append(struct.pack(">HI", 0xc001, len(payload)) + payload)

        for color_name, (r, g, b) in colors:
            # 0x0001: Color entry block
            name_u16 = (color_name + "\0").encode("utf-16-be")
            name_len = len(color_name) + 1
            # Color Mode: "RGB ", 3x float32, Color Type: 2 (Normal / Process) or 0 (Global)
            # Global (0) allows linked swatches in Illustrator
            color_payload = (
                struct.pack(">H", name_len)
                + name_u16
                + b"RGB "
                + struct.pack(">fffH", float(r), float(g), float(b), 0)
            )
            blocks.append(struct.pack(">HI", 0x0001, len(color_payload)) + color_payload)

        if group_name:
            # 0xc002: Group end block
            blocks.append(struct.pack(">HI", 0xc002, 0))

    # Header: "ASEF", Version 1.0, Total block count
    header = b"ASEF" + struct.pack(">HHI", 1, 0, len(blocks))
    return header + b"".join(blocks)


def parse_and_export(css_path: Path, output_ase_path: Path):
    text = css_path.read_text(encoding="utf-8")
    lines = text.splitlines()

    groups: list[tuple[str, list[tuple[str, tuple[float, float, float]]]]] = []

    # Helper to clean token names
    def clean_name(t_name: str) -> str:
        name = t_name.strip()
        if name.startswith("--color-"):
            name = name[8:]
        elif name.startswith("--"):
            name = name[2:]
        return name

    # 1. Core Brand Colors (L12-L24)
    core_lines = "\n".join(lines[11:24])
    core_matches = re.findall(r"(--[a-zA-Z0-9_-]+)\s*:\s*(#[0-9a-fA-F]{3,8})", core_lines)
    core_swatches = [(clean_name(k), hex_to_srgb(v)) for k, v in core_matches]
    groups.append(("1. Core Brand Colors", core_swatches))

    # 2. The 7 Deep Green Contenders (L25-L35)
    green_lines = "\n".join(lines[25:35])
    green_matches = re.findall(r"(--[a-zA-Z0-9_-]+)\s*:\s*(#[0-9a-fA-F]{3,8})", green_lines)
    green_swatches = [(clean_name(k), hex_to_srgb(v)) for k, v in green_matches]
    groups.append(("2. Deep Green Contenders", green_swatches))

    # 3. Medici Cypress Scale (L37-L50)
    cypress_lines = "\n".join(lines[36:50])
    cypress_matches = re.findall(r"(--[a-zA-Z0-9_-]+)\s*:\s*(#[0-9a-fA-F]{3,8})", cypress_lines)
    cypress_swatches = [(clean_name(k), hex_to_srgb(v)) for k, v in cypress_matches]
    groups.append(("3. Medici Cypress Scale", cypress_swatches))

    # 4. Astrolabe Brass Scale (L52-L65)
    brass_lines = "\n".join(lines[51:65])
    brass_matches = re.findall(r"(--[a-zA-Z0-9_-]+)\s*:\s*(#[0-9a-fA-F]{3,8})", brass_lines)
    brass_swatches = [(clean_name(k), hex_to_srgb(v)) for k, v in brass_matches]
    groups.append(("4. Astrolabe Brass Scale", brass_swatches))

    # 5. Titanium + Gunmetal + Gulf (OKLCH :root tokens, L126-L185)
    root_lines = "\n".join(lines[126:185])
    root_matches = re.findall(
        r"(--[a-zA-Z0-9_-]+)\s*:\s*oklch\(\s*([\d.]+)%?\s+([\d.]+)\s+([\d.]+)\s*\)", root_lines
    )
    root_swatches = []
    for k, l_str, c_str, h_str in root_matches:
        rgb = oklch_to_srgb(float(l_str), float(c_str), float(h_str))
        root_swatches.append((clean_name(k), rgb))
    groups.append(("5. Titanium + Gunmetal + Gulf (OKLCH)", root_swatches))

    # 6. Gradient Key Colors (OKLCH starting stops from @theme inline, L222+)
    grad_lines = "\n".join(lines[221:])
    grad_matches = re.findall(
        r"(--gradient-[a-zA-Z0-9_-]+)\s*:\s*linear-gradient\(\s*180deg in oklch,\s*oklch\(\s*([\d.]+)%?\s+([\d.]+)\s+([\d.]+)\s*\)\s*0%",
        grad_lines,
    )
    grad_swatches = []
    for k, l_str, c_str, h_str in grad_matches:
        rgb = oklch_to_srgb(float(l_str), float(c_str), float(h_str))
        grad_swatches.append((clean_name(k), rgb))
    groups.append(("6. Gradient Accent Colors (OKLCH)", grad_swatches))

    # Build binary ASE
    ase_bytes = build_ase_file(groups)
    output_ase_path.write_bytes(ase_bytes)

    total_swatches = sum(len(c) for _, c in groups)
    print(f"Successfully exported {total_swatches} swatches in {len(groups)} groups to {output_ase_path} ({len(ase_bytes)} bytes).")


if __name__ == "__main__":
    base_dir = Path(__file__).resolve().parent.parent
    css_file = base_dir / "src" / "styles" / "sophomores-tailwind-v4.css"
    out_file = base_dir / "src" / "styles" / "sophomores.ase"
    parse_and_export(css_file, out_file)
