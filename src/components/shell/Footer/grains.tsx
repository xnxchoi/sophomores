export const BrightGrains = () => {
  /* Mersi's grain (--texture-grain), footer only, at the owner's values: 150 px tiles, two layers, the second half a
          tile off (owner, 21 Nov: "a bit more texture"). isolate keeps the blend in the footer, and -z-1 puts it under the
          text, over only the footer's colour (Review-B: over the text it cost ~7 % contrast). Color-dodge, on the footer
          ground in both themes. Owner, 28 Nov: "dim the grain a bit": from his 45 % and 35 % to 22 % and 17 %, the same
          ratio, the least dimming that keeps the single brightest speck next to Singer Stone at 7:1 (measured 4.8:1 live
          before; simulated with the real texture over gunmetal: 30 %/23 % would leave 6.2:1). Owner, 30 Nov: "make the grains a
          BIT stronger on darkmode": dark takes those 30 %/23 %, on the darker Carbon Deep ground. Owner, 6 Dec: "I do not
          see the grain on the footer anymore": the dark footer has been pure black (--noir-pur) since 30 Nov, and colour
          dodge over black stays black, so dark blends with screen instead. Simulated with the real texture, the specks then
          stand off black by 1.15:1 at the 99th percentile and 1.43:1 at the brightest, against light mode's 1.10:1 and
          1.39:1 on gunmetal (so still "a bit stronger" in dark), with Titanium text at 11.7:1 or better. */
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-1 bg-(image:--texture-grain) bg-size-[150px] bg-center opacity-22 mix-blend-color-dodge dark:opacity-30 dark:mix-blend-screen"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-1 bg-(image:--texture-grain) bg-size-[150px] bg-position-[75px_75px] opacity-17 mix-blend-color-dodge dark:opacity-23 dark:mix-blend-screen"
      />
    </>
  );
};
