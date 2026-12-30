import { useId } from "react";
import campuses from "../campuses.json";

export const guides = {
  bhel: [
    "https://bhavansbhelhyd.com/achievements/INTRODUCTION%20OF%20NEW%20SCHOOL%20UNIFORM.pdf",
    "White remains the regular school uniform.",
    "For sports and physical education, the school specifies a grey shirt with navy blue trousers.",
  ],
  army: [
    "https://www.apsbolarum.edu.in/public/assets/images/documents/School-Uniform26.pdf",
    "White half-sleeve logo shirt and tie. Boys wear grey shorts in I–VI and grey trousers in VII–XII. Girls wear a grey skirt in I–II and a divided skirt from III.",
    "Black shoes, steel-grey socks and black hair bands or ribbons. On Wednesdays, wear the house T-shirt, tracksuit, white shoes and socks, and white hair accessories.",
  ],
  hps: [
    "https://www.hpsbegumpet.org.in/school-uniform-details/",
    "Boys wear khaki shirts with khaki shorts in I–VIII and trousers from IX. Girls in I–XII wear a cream shirt, olive pinafore and matching belt with black cycling shorts.",
    "Black shoes, khaki socks for boys and white socks for primary girls. Navy cardigan for winter. For PT, wear a white T-shirt with house shorts or, for girls from VI, a house-colour divided skirt. White sports shoes.",
  ],
  ram: [
    "https://hpsramanthapur.org/school-uniform/",
    "Boys wear short-sleeve khaki shirts with shorts, switching to khaki trousers in VIII. Girls wear a cream blouse and olive pinafore.",
    "Black shoes with khaki socks for boys and white socks for girls. Boys wear a black belt. For sports, pair a white round-neck logo T-shirt with house shorts. Girls switch from shorts to a divided skirt in V.",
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
  bhel: ["White daily uniform", "Grey sports shirt", "Navy blue sports trousers"],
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
    "House divided skirt",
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
    "White logo PT shirt",
    "House shorts",
    "Divided skirt",
  ],
  sancta: ["Uniform shirt", "Shorts", "Track pants", "House T-shirt", "Socks", "Velcro shoes", "Jacket"],
  jhps: ["Shirt", "Shorts", "Trousers", "Pinafore", "Tunic", "Belt", "Shoes", "Socks"],
};

// Illustrations are reference combinations, never SKUs or stock claims.
const looks = {
  chirec: [["Fine stripes · navy trim", "#f4f6fa", null, "stripe"]],
  sarathi: [["Red checks · light collar", "#fff4e8", null, "check"]],
  bhavan: [
    ["Activity · blue and navy", "#77b6e6", "#202956"],
    ["Activity · white and grey", "#ffffff", "#757682"],
  ],
  bhel: [
    ["PE · grey and navy", "#b0b3bb", "#1f3152"],
  ],
  army: [
    ["White shirt · grey shorts", "#fff", "#777d84", "shorts"],
    ["White shirt · grey skirt", "#fff", "#777d84", "skirt"],
    ["White shirt · grey trousers", "#fff", "#777d84"],
  ],
  hps: [
    ["Boys I–VIII", "#c5ae80", "#b29968", "shorts"],
    ["Boys IX onwards", "#c5ae80", "#b29968"],
    ["Girls I–XII", "#fff3d7", "#6a7042", "pinafore"],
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

// Context for campuses with no current full uniform list. Keep this separate
// from shoppable items and checklists, even when a historical schedule exists.
const meridianNote = [
  "An earlier Meridian admissions FAQ lists sportswear on Monday, Wednesday, Friday and Saturday, with regular uniform on Tuesday and Thursday. The original FAQ has moved. Confirm the timetable and colours with this branch.",
  "https://meridianschool.in/Admission.html", "Meridian admissions",
];
const references = {
  dps: [
    "A shared copy of the October 2023 Cambridge Term 2 circular specifies black shoes and white school socks. It excludes hoodies and smartwatches. Check the current rules for your programme.",
    "https://scribd.com/document/720304408/Term-2-Student-Circular", "Cambridge · 2023 circular on Scribd",
  ],
  dav: [
    "A shared copy of the 2026–27 cycle test instructions calls for full school uniform and an ID card. Watches and electronic devices are prohibited for the test. The notice does not specify everyday colours.",
    "https://scribd.com/document/1067376984/Students-Instructions-for-Cycle-Test-1-Vi-x", "Cycle test · 2026–27 instructions on Scribd",
  ],
  meridian: meridianNote,
  banjara: meridianNote,
  komp: meridianNote,
  kukat: meridianNote,
  uppal: meridianNote,
  rockwell: [
    "Rockwell sends uniform details with the welcome kit after admission. Use that list to check sizes, colours and accessories.",
    "https://rockwellinternationalschool.com/apply-online-admission-rockwell-international-school-hyderabad", "Rockwell admission process",
  ],
  suchitra: [
    "Suchitra lists uniform and book details with the welcome kit, before orientation. Check the kit for your child’s programme.",
    "https://suchitra.in/enquire-now", "Suchitra joining steps",
  ],
  sarathi: [
    "The school describes house colours on Saturdays. Its Monday assembly description refers to cabinet and band uniforms.",
    "https://sarathischool.org/students-life/", "Sarathi student life",
  ],
  vidya: [
    "A secondary source describes Vidyaranya as having no prescribed uniform. Confirm with the school before buying any set.",
    "https://en.wikipedia.org/wiki/Vidyaranya_High_School", "Secondary source · Wikipedia",
  ],
  kv: [
    "A 2012 report on the KVS network describes red, blue and white checks with grey trousers or skirts. This is historical information. The parade outfit pictured in the directory is ceremonial.",
    "https://timesofindia.indiatimes.com/city/pune/kendriya-vidyalaya-students-to-get-new-uniforms/articleshow/14690352.cms", "Historical report · Times of India",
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
  const patterned = cut === "stripe" || cut === "check";
  const trim = cut === "stripe" ? "#1c3359" : shirt;
  const skirt = cut === "skirt" || cut === "pinafore";
  const hem = cut === "shorts" ? 93 : 119;
  return (
    <figure>
      <svg aria-hidden="true" viewBox="0 0 100 128">
        <defs>
          {patterned && (
            <pattern id={id + "-fabric"} width="4" height="4" patternUnits="userSpaceOnUse">
              <rect width="4" height="4" fill={shirt} />
              {cut === "check" ? (
                <path d="M1 0V4 M0 1H4" stroke="#ae3442" strokeOpacity=".72" strokeWidth="1.4" />
              ) : (
                <path d="M1 0V4 M3 0V4" stroke="#28446c" strokeWidth=".55" />
              )}
            </pattern>
          )}
          <linearGradient id={id}>
            <stop stopColor="#102035" stopOpacity=".16" />
            <stop offset=".4" stopColor="#fff" stopOpacity=".13" />
            <stop offset="1" stopColor="#102035" stopOpacity=".12" />
          </linearGradient>
        </defs>
        <g stroke="#172438" strokeOpacity=".26" strokeLinejoin="round">
          <g transform={bottom ? undefined : "translate(0 26)"}>
            <path fill={patterned ? `url(#${id}-fabric)` : shirt} d="M37 9 Q50 15 63 9 L81 16 94 40 77 48 73 38 73 60 27 60 27 38 23 48 6 40 19 16Z"/>
            {cut === "stripe" && <path d="M7 38L24 46 M93 38L76 46" stroke={trim} strokeOpacity="1" strokeWidth="4" />}
            <path fill={trim} d="M37 9 L50 21 39 28 30 12Z M63 9 L50 21 61 28 70 12Z"/>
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
  const reference = references[id];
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
          <div className="outfits">
            {looks[id]?.map(look => <Outfit key={look[0]} look={look} />)}
          </div>
          <p>{photo} These illustrations reflect the photo. Confirm the current dress code before ordering.</p>
        </>}
        {reference && <>
          <p>{reference[0]}</p>
          <a href={reference[1]} target="_blank" rel="noreferrer">{reference[2]} ↗</a>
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
