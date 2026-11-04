import { Link } from "react-router-dom";

interface PageIntroProps {
  label: string;
  title: string;
  description: string;
  linkText: string;
  linkTo: string;
}

export default function PageIntro({ label, title, description, linkText, linkTo }: PageIntroProps) {
  return (
    <div className="draw-intro mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <svg aria-hidden="true" className="draw-intro-ornament" viewBox="0 0 240 240" fill="none">
        <circle cx="120" cy="120" r="87" />
        <circle cx="120" cy="120" r="72" strokeDasharray="2 7" />
        <path d="M120 13v24M120 203v24M13 120h24M203 120h24M44 44l17 17M179 179l17 17M196 44l-17 17M61 179l-17 17" />
        <path d="M139 65a54 54 0 1 0 38 81A49 49 0 0 1 139 65Z" />
        <path d="m120 86 4 23 23 4-23 4-4 23-4-23-23-4 23-4 4-23Z" />
        <circle cx="164" cy="76" r="3" fill="currentColor" stroke="none" />
      </svg>
      <div>
        <p className="section-kicker">{label}</p>
        <h1 className="font-display text-4xl text-paleGold sm:text-5xl">{title}</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[#b8aa9a]">{description}</p>
      </div>
      <Link className="text-sm text-oracleGold transition hover:text-paleGold" to={linkTo}>
        {linkText} →
      </Link>
    </div>
  );
}
