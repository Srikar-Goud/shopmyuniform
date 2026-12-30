import { useId } from "react";
import campuses from "../campuses.json";

export const guides = {
  army: [
    "https://www.apsbolarum.edu.in/public/assets/images/documents/School-Uniform26.pdf",
    "White half-sleeve logo shirt and tie. Boys wear grey shorts in I–VI and grey trousers in VII–XII. Girls wear a grey skirt in I–II and a divided skirt from III.",
    "Black shoes, steel-grey socks and black hair bands or ribbons. On Wednesdays, wear the house T-shirt, tracksuit, white shoes and socks, and white hair accessories.",
  ],
  hps: [
    "https://www.hpsbegumpet.org.in/school-uniform-details/",
    "Boys wear khaki shirts with khaki shorts in I–VIII and trousers from IX. Primary girls wear a cream shirt, olive pinafore and matching belt with black cycling shorts.",
    "Black shoes, khaki socks for boys and white socks for primary girls. Navy cardigan for winter. For PT, a white T-shirt, house shorts, white socks and sports shoes.",
  ],
  ram: [
    "https://hpsramanthapur.org/school-uniform/",
    "Boys wear short-sleeve khaki shirts with shorts, switching to khaki trousers in VIII. Girls wear a cream blouse and olive pinafore.",
    "Black shoes with khaki socks for boys and white socks for girls. Boys wear a black belt. Check the school’s sports chart for house colours and shorts or divided skirts.",
  ],
  jhps: [
    "https://www.jhpublicschool.com/uniform/",
    "The primary guide shows a light shirt with shorts or a pinafore. Secondary pupils switch to trousers with a shirt or tunic. Senior secondary outfits have a blue top.",
    "Check the school’s illustrated chart for the belt, footwear and the exact combination for each stage.",
  ],
  sancta: [
    "https://innovinc.in/collections/serilingampally",
    "The shop linked by the school lists uniform shirts, shorts, track pants and house T-shirts.",
    "The collection also includes socks, Velcro shoes and jackets. Check your child’s house and class before choosing colours.",
  ],
};

export const recommendedChecks = {
  army: [
    "White shirt",
    "Grey shorts",
    "Grey trousers",
    "Grey skirt",
    "Tie",
    "House T-shirt",
    "Tracksuit",
    "Black shoes",
    "White shoes",
    "Steel-grey socks",
    "White socks",
    "Hair bands / ribbons",
  ],
  hps: [
    "Khaki shirt",
    "Khaki shorts",
    "Khaki trousers",
    "Cream blouse",
    "Olive pinafore",
    "Cycling shorts",
    "Belt",
    "Navy cardigan",
    "White PT shirt",
    "House shorts",
    "Black shoes",
    "White shoes",
    "Khaki socks",
    "White socks",
  ],
  ram: [
    "Khaki shirt",
    "Khaki shorts",
    "Khaki trousers",
    "Cream blouse",
    "Olive pinafore",
    "Black belt",
    "Black shoes",
    "Khaki socks",
    "White socks",
    "PT shirt",
    "House shorts",
    "Divided skirt",
  ],
  sancta: ["Uniform shirt", "Shorts", "Track pants", "House T-shirt", "Socks", "Velcro shoes", "Jacket"],
  jhps: ["Shirt", "Shorts", "Trousers", "Pinafore", "Tunic", "Belt", "Shoes", "Socks"],
};

// Illustrations are reference combinations, never SKUs or stock claims.
const looks = {
  army: [
    ["White shirt · grey shorts", "#fff", "#777d84", "shorts"],
    ["White shirt · grey skirt", "#fff", "#777d84", "skirt"],
    ["White shirt · grey trousers", "#fff", "#777d84"],
  ],
  hps: [
    ["Boys I–VIII", "#c5ae80", "#b29968", "shorts"],
    ["Boys IX onwards", "#c5ae80", "#b29968"],
    ["Primary girls", "#fff3d7", "#6a7042", "pinafore"],
  ],
  ram: [
    ["Boys before VIII", "#c5ae80", "#b29968", "shorts"],
    ["Boys VIII onwards", "#c5ae80", "#b29968"],
    ["Girls", "#fff3d7", "#6a7042", "pinafore"],
  ],
  jhps: [
    ["Primary · light shirt", "#f7f6ee"],
    ["Senior secondary · blue top", "#84b3d9"],
  ],
};

const observations = {
  chirec: "The classroom photo shows fine vertical stripes, navy collars and navy sleeve trim.",
  sarathi: "The classroom photo shows red checks, light collars and red hair ribbons.",
  bhavan: "The activity photo shows light blue tops with dark blue bottoms and white tops with grey bottoms. Confirm the daily uniform separately.",
};

export function campusFor(school) {
  if (!school?.name) return;
  return campuses.find(c => c.name === school.name &&
    school.address?.toLowerCase().includes(c.area.toLowerCase()));
}

function Outfit({ look }) {
  const [label, shirt, bottom, cut] = look;
  const id = useId();
  const skirt = cut === "skirt" || cut === "pinafore";
  const hem = cut === "shorts" ? 93 : 119;
  return (
    <figure>
      <svg aria-hidden="true" viewBox="0 0 100 128">
        <defs>
          <linearGradient id={id}>
            <stop stopColor="#102035" stopOpacity=".16" />
            <stop offset=".4" stopColor="#fff" stopOpacity=".13" />
            <stop offset="1" stopColor="#102035" stopOpacity=".12" />
          </linearGradient>
        </defs>
        <g stroke="#172438" strokeOpacity=".26" strokeLinejoin="round">
          <g transform={bottom ? undefined : "translate(0 26)"}>
            <path fill={shirt} d="M37 9 Q50 15 63 9 L81 16 94 40 77 48 73 38 73 60 27 60 27 38 23 48 6 40 19 16Z"/>
            <path fill={shirt} d="M37 9 L50 21 39 28 30 12Z M63 9 L50 21 61 28 70 12Z"/>
            <path d="M50 21V60 M9 36L25 44 M91 36L75 44 M56 31H68V41L62 44 56 41Z" fill="none"/>
          </g>
          {cut === "pinafore" && <path fill={bottom} d="M28 13L34 10 50 37 66 10 72 13 72 60H28Z"/>}
          {bottom && <>
            <path fill={bottom} d={skirt ? "M27 58H73L84 107H16Z" :
              `M27 58H73L76 ${hem}H54L50 79 46 ${hem}H24Z`}/>
            <path fill={`url(#${id})`} d="M27 58H73V64H27Z"/>
            {skirt && <path fill="none" d="M34 64L28 107 M44 64L42 107 M56 64L58 107 M66 64L72 107"/>}
          </>}
        </g>
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  );
}

export function DressCode({ school }) {
  const { id, area, url } = school;
  const guide = guides[id];
  const photo = observations[id];
  return (
    <section className="dress-code">
      {guide ? <>
        <h3>{id === "sancta" ? "Supplier range" : "Uniform guide"} · {area}</h3>
        {looks[id] && <>
          <div className="outfits">{looks[id].map(look => <Outfit key={look[0]} look={look}/>)}</div>
          <small>Illustrations only. Check the guide for exact shades, badges and accessories.</small>
        </>}
        <p>{guide[1]}</p>
        <p>{guide[2]}</p>
        <a href={guide[0]} target="_blank" rel="noreferrer">
          View {id === "sancta" ? "supplier collection" : "school guide"} ↗
        </a>
      </> : <>
        <h3>{photo ? "Photo reference" : "Dress code unconfirmed"} · {area || school.name}</h3>
        {photo && <>
          <img src={"/campuses/" + id + ".webp"} alt={photo} width="760" height="507" loading="lazy" />
          <p>{photo} A photo alone cannot confirm the dress code.</p>
        </>}
        <p>Ask {school.name}{area && " (" + area + ")"} for the current class list before ordering daily wear, sportswear or accessories.</p>
        {url && <a href={url} target="_blank" rel="noreferrer">Visit school website ↗</a>}
      </>}
    </section>
  );
}

export function CollectionGuide({ school }) {
  if (!school) return null;
  const campus = campusFor(school) || school;
  return (
    <details className="collection-guide" key={school._id}>
      <summary>{school.name} · {campus.area || school.address} — Dress code</summary>
      <DressCode school={campus} />
    </details>
  );
}
