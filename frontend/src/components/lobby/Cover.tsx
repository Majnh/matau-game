const art = ["lat-mat", "sam-loc", "phom", "poker", "xi-rach", "ban-tiec-combo"];
export function Cover({ slug }: { slug: string }) {
  if (slug === "balatro") {
    return (
      <span aria-hidden="true" className="arc-art arc-balatro-art">
        <b className="arc-b-card arc-b-left">A♠</b>
        <b className="arc-b-card arc-b-mid">🃏</b>
        <b className="arc-b-card arc-b-right">X3</b>
      </span>
    );
  }
  const i = art.indexOf(slug);
  return i === -1 ? (
    <span aria-hidden="true" className="arc-art arc-numbers"><i>12</i><i>77</i><i>55</i></span>
  ) : (
    <span aria-hidden="true" className="arc-art" style={{ backgroundPosition: (i % 3) * 50 + "% " + (i > 2 ? 100 : 0) + "%" }} />
  );
}
