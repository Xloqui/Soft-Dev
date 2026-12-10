import { useId } from "react";
import "./WildcatRoar.css";

const SRC = "/assets/wildcats-logo.png";
const JAW = "524,650 534,600 556,600 572,628 592,620 694,620 714,630 732,600 752,600 764,650 762,735 724,778 655,796 578,788 532,748 520,700";
// The lettering is redrawn on top, so the jaw drops behind it
const TEXT = "0,600 525,600 525,720 505,750 545,785 610,798 720,795 800,770 1283,740 1283,1226 0,1226";

export default function WildcatRoar({ size = 220 }) {
  const id = useId();
  const logo = { href: SRC, width: 1283, height: 1226 };

  return (
    <svg
      className="roar"
      viewBox="0 0 1283 1226"
      width={size}
      role="img"
      aria-label="Wildcats logo"
    >
      <defs>
        <clipPath id={`${id}jaw`}><polygon points={JAW} /></clipPath>
        <clipPath id={`${id}text`}><polygon points={TEXT} /></clipPath>
      </defs>
      <g className="roar-head">
        <image {...logo} />
        <polygon points={JAW} fill="#2b0306" />
        <g className="roar-jaw">
          <image {...logo} clipPath={`url(#${id}jaw)`} />
        </g>
        <image {...logo} clipPath={`url(#${id}text)`} />
      </g>
    </svg>
  );
}
