// Keep crawler metadata in the static HTML, including the generated demo.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const root = new URL("../public/", import.meta.url);
const origin = "https://agenting.tech";
export const pages = {
  home: {
    file:"desk.html", path:"/desk",
    title:"All your agents. One workspace. · Agenting Desk",
    description:"Start tasks, follow conversations and review changes in a local desktop workspace. Track agent usage and costs by project.",
    alt:"All your agents. One dashboard. A skyline of blue, purple and mint token stacks."
  },
  demo: {
    file:"demo.html", path:"/demo",
    title:"Try the interactive dashboard · Agenting Desk",
    description:"Try Board and Canvas, inspect a subagent and explore project costs and request timelines with fictional data.",
    alt:"The Agenting Desk interactive demo showing a week of fictional token usage."
  },
  board: {
    file:"desk/leaderboard.html", path:"/desk/leaderboard",
    title:"Coding agent leaderboard · Agenting Desk",
    description:"Explore all-time token rankings and see how usage is split across agents. Participation is voluntary.",
    alt:"The Agenting Desk community leaderboard with a three-place podium."
  },
  tour: {
    file:"tour.html", path:"/tour",
    title:"Watch the 24-second dashboard tour · Agenting Desk",
    description:"Follow a token spike from the daily chart to the project behind it, then see how to share Token Wrapped.",
    alt:"The Agenting Desk dashboard tour. A play button over an isometric skyline of token stacks."
  }
};

function metadata(page, image) {
  const url = origin + page.path;
  return `<!-- social -->
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Agenting Desk">
  <meta property="og:title" content="${page.title}">
  <meta property="og:description" content="${page.description}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${image}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${page.alt}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${page.title}">
  <meta name="twitter:description" content="${page.description}">
  <meta name="twitter:image" content="${image}">
  <meta name="twitter:image:alt" content="${page.alt}">
  <!-- /social -->`;
}

export function hash(data) {
  return createHash("sha256").update(data).digest("hex").slice(0,10);
}

export function sync(name, filename, write) {
  const page = pages[name];
  const file = new URL(page.file,root);
  const html = readFileSync(file,"utf8");
  const block = metadata(page,origin+"/assets/"+filename);
  const pattern = /<!-- social -->[\s\S]*?<!-- \/social -->/;
  const updated = pattern.test(html) ? html.replace(pattern,block) : html.replace("</title>", "</title>\n  "+block);
  if (html !== updated) {
    if (!write) throw new Error("Outdated social metadata for "+page.file);
    writeFileSync(file,updated);
  }
}

// Check the actual bytes, so replacing a card at an already-cached URL fails tests.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [name,page] of Object.entries(pages)) {
    const html = readFileSync(new URL(page.file,root),"utf8");
    const filename = html.match(/name="twitter:image" content="[^"]+\/assets\/(share-[\w-]+\.png)"/)?.[1];
    if (!filename) throw new Error("Missing social image in "+page.file);
    const data = readFileSync(new URL("assets/"+filename,root));
    if (filename !== `share-${name}-${hash(data)}.png` || data.readUInt32BE(16)!==1200 || data.readUInt32BE(20)!==630) {
      throw new Error("Rebuild the social image for "+name);
    }
    sync(name,filename,false);
    console.log("Verified",page.path,filename);
  }
}
