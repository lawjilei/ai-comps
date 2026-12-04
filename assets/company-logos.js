(() => {
  // These marks come from company sites and published brand assets. Keep aliases explicit.
  // Entries list the local file name, artwork source, company names, and optional dark plate.
  const brands = [
    ["aalo", "https://cdn.prod.website-files.com/6a041fc89fb1bebfac0d93d2/6a43a69a153a7946b8aa345a_favicon-light-mode.png", "Aalo Atomics"],
    ["ab-energy", "https://www.gruppoab.com/icons/icon-512x512.png?v=cbf87e8231e0ccf222cb24fb1dd032bf", "AB Energy USA"],
    ["aep", "https://www.aep.com/favicon.ico", "American Electric Power|AEP|AEP Texas|AEP Ohio"],
    ["aggreko", "https://www.aggreko.com/favicon.ico", "Aggreko"],
    ["aib", "https://www.aib.us/icon.png?icon.0sa8z40ama7ad.png", "AIB Data Centers|AIB"],
    ["aligned", "https://aligneddc.com/wp-content/uploads/2025/08/cropped-favicon-3-192x192.png", "Aligned Data Centers"],
    ["amazon", "https://www.aboutamazon.com/_next/static/media/apple-touch-icon.706b1b87.png", "Amazon|AMZN"],
    ["amd", "https://www.amd.com/content/dam/code/images/favicon/favicon.ico", "AMD"],
    ["ansaldo", "https://www.ansaldoenergia.com/typo3conf/ext/sculptor_ansaldoenergia/Resources/Public/img/favicons/favicon.ico", "Ansaldo Energia"],
    ["anthropic", "https://www.anthropic.com/favicon.ico", "Anthropic"],
    ["applied-digital", "https://cdn.prod.website-files.com/667211036fda1fadbea65277/66cf185f45785954713ab429_applieddigital-webclip-256x256.png", "Applied Digital|APLD|Base Electron (Applied Digital)"],
    ["atlas", "https://www.atlas.energy/wp-content/themes/atlas/images/favicon/apple-touch-icon.png", "Atlas Energy Solutions"],
    ["aws", "https://a0.awsstatic.com/libra-css/images/site/touch-icon-ipad-144-smile.png", "Amazon Web Services|AWS"],
    ["babcock", "https://www.babcock.com/_resources/themes/Babcock/images/favicon.ico", "Babcock & Wilcox"],
    ["baker-hughes", "https://www.bakerhughes.com/themes/custom/bh/favicon.ico", "Baker Hughes|Baker Hughes (via Colusa)"],
    ["bitdeer", "https://www.bitdeer.com/favicon.ico", "Bitdeer|Bitdeer AI|BTDR"],
    ["blackrock", "https://www.blackrock.com/favicon.ico", "BlackRock|BlackRock-managed funds"],
    ["blackstone", "https://www.blackstone.com/wp-content/uploads/sites/2/2020/01/bx-favicon-192.png?w=192", "Blackstone|Blackstone JV"],
    ["bloom-energy", "https://s29.q4cdn.com/452919417/files/favicon.ico", "Bloom Energy"],
    ["blue-owl", "https://www.blueowl.com/themes/custom/blueowl/favicon.ico", "Blue Owl|Blue Owl-managed funds"],
    ["boomsupersonic", "https://boomsupersonic.com/apple-icon.png?apple-icon.1a8e0wp0zuub1.png", "Boom Supersonic"],
    ["boost-run", "https://boostrun.com/favicon.ico", "Boost Run|BRUN"],
    ["boyd-cat", "https://boydcat.com/wp-content/uploads/2024/11/cropped-favicon-1-192x192.png", "Boyd CAT"],
    ["brookfield", "https://www.brookfield.com/themes/custom/brookfield/images/favicon/apple-touch-icon.png?v=PYeg8783YP20190613", "Brookfield"],
    ["capital-power", "https://www.capitalpower.com/wp-content/uploads/2019/07/CPTL_FAV_Icon_256x256.png", "Capital Power"],
    ["caterpillar", "https://www.caterpillar.com/content/dam/favicons/favicon.ico", "Caterpillar|CAT"],
    ["cerebras", "https://cdn.sanity.io/images/e4qjo92p/production/e7a55ae5ab7e2c4fdfd4e66a51f628d1f2f44207-967x967.png?w=512&h=512&fit=max&auto=format", "Cerebras"],
    ["chevron", "https://www.chevron.com/assets/fav/favicon.ico?v=7k4MjPGMX6", "Chevron|Chevron (Energy Forge One)"],
    ["cifr", "https://cipherdigital.com/wp-content/uploads/2026/03/cropped-favicon-192x192.png", "Cipher Digital|Cipher Mining|CIFR"],
    ["cleanspark", "https://www.cleanspark.com/assets/v3/img/icon/favicon-192x192.png", "CleanSpark|CLSK"],
    ["colocation-cologix", "https://cologix.com/wp-content/uploads/2026/11/cropped-cologix-navy-192x192.png", "Cologix"],
    ["conduit", "https://images.squarespace-cdn.com/content/v1/62387dbe6e5a4a5db1635652/04b3d201-370e-4928-83ea-381ff41d8e1b/favicon.ico?format=100w", "Conduit Power"],
    ["constellation", "https://www.constellationenergy.com/content/dam/constellationenergy/icons/miscellaneous/favicon.ico", "Constellation"],
    ["core-scientific", "https://corescientific.com/wp-content/uploads/2025/03/cropped-favicon-192x192-1.webp", "Core Scientific|CORZ"],
    ["core42", "https://www.core42.ai/hubfs/Core42_Logo_Icon_RGB_Slate_Black_and_Impact_Green_Duo-Tone.png", "Core42"],
    ["coreweave", "https://cdn.prod.website-files.com/62ba1fb86485b6d5029975c4/676dd39272d1e888a56c48ad_logo_coreweave_solo_256x256.png", "CoreWeave|CRWV"],
    ["crusoe", "https://cdn.prod.website-files.com/6855c1aa175582ee23e0aa19/687fc08be763a844e55c26ca_32.png", "Crusoe"],
    ["digi-power-x", "https://www.digipowerx.com/icon.png", "Digi Power X|DGXX"],
    ["doe", "https://www.energy.gov/themes/custom/energy_gov/favicon.ico", "U.S. Department of Energy"],
    ["doosan", "https://www.doosanenerbility.com/images/favicon.ico", "Doosan Enerbility"],
    ["dte-energy", "https://www.dteenergy.com/etc.clientlibs/dte-website/clientlibs/clientlib-site/resources/images/favicon.ico", "DTE Energy|DTE Electric"],
    ["duke-energy", "https://news.duke-energy.com/media/themes/560afbb95e8eef780e8068e5/images/favicon.ico", "Duke Energy|Duke Energy Carolinas"],
    ["el-paso-electric", "https://www.epelectric.com/el-paso-electric/assets/img/favicon/apple-touch-icon.png", "El Paso Electric"],
    ["enerflex", "https://www.enerflex.com/wp-content/uploads/logo-small-1.png", "Enerflex"],
    ["energy-vault", "https://f.hubspotusercontent20.net/hubfs/6581523/ev-fav.png", "Energy Vault"],
    ["entergy", "https://www.entergy.com/wp-content/uploads/2024/06/FavIcon.png", "Entergy|Entergy Louisiana"],
    ["equinix", "https://www.equinix.com/etc.clientlibs/eqxcorp/clientlibs/clientlibs-resources/resources/favicon-192.png", "Equinix"],
    ["erock", "https://erock.com/wp-content/uploads/2026/04/cropped-cropped-EROCK-FAVICON-32x32-1-192x192.webp", "ERock|Enchanted Rock|ERock (Enchanted Rock)"],
    ["everllence", "https://www.everllence.com/favicon/favicon.ico", "Everllence"],
    ["fermi", "https://fermiamerica.com/wp-content/uploads/2025/04/cropped-Favicon-192x192.png", "Fermi America|FRMI"],
    ["fluidstack", "https://fluidstack.io/icon.png", "Fluidstack"],
    ["fuelcell-energy", "https://www.fuelcellenergy.com/hubfs/fuel-cell-logo-1.jpg", "FuelCell Energy"],
    ["galaxy", "https://www.galaxy.com/favicon.ico", "Galaxy|Galaxy Digital|GLXY|Galaxy’s private substation"],
    ["ge-vernova", "https://www.gevernova.com/themes/custom/ge_vernova_unified/favicon.ico", "GE Vernova"],
    ["google", "https://www.gstatic.com/marketing-cms/assets/images/5b/b0/3a62c7b4486e943fceeeb3fe90df/g-about-gatg.png=n-w64-h65-fcrop64=1,000005f5ffffffff-rw", "Google|Alphabet|GOOG|GOOGL"],
    ["halliburton", "https://www.halliburton.com/content/dam/halliburton/assets/icons/favicon.ico", "Halliburton"],
    ["hillcore", "https://hillcoregroup.com/wp-content/uploads/elementor/thumbs/logo-r9uzdfp8zi62juhongxd6cj2n0leeqlgbt62cohzfm.webp", "Hillcore Group|Hillcore Energy Capital", "dark"],
    ["hive", "https://www.hivedigitaltechnologies.com/static/hivesite/images/favicon.webp", "HIVE Digital Technologies|HIVE (BUZZ HPC)|HIVE"],
    ["hut8", "https://www.hut8.com/favicon-96x96.png", "Hut 8|HUT"],
    ["innio", "https://www.innio.com/wp-content/uploads/2024/10/favicon-300x300.png", "INNIO"],
    ["iren", "https://iren.com/favicon.ico", "IREN"],
    ["jacobs", "https://www.jacobs.com/themes/custom/jacobs/favicon.ico", "Jacobs"],
    ["jane-street", "https://www.janestreet.com/assets/logo-icon-9e6fdb3acda4d55b6bd69fdbd70de6ee35c1e766594753226b6b144866872951.png", "Jane Street"],
    ["jera", "https://www.jera.co.jp/static/favicon.ico", "JERA"],
    ["kiewit", "https://www.kiewit.com/wp-content/uploads/2026/02/FAVICO.webp", "Kiewit"],
    ["kodiak", "https://kodiakgas.com/wp-content/uploads/2024/02/Kodiak-Gas-Logo-White-2-1.png", "Kodiak Gas Services", "dark"],
    ["lambda", "https://lambda.com/hubfs/raw_assets/33/public/@projects/Lambda%20Marketing%20Website/lambda-theme/assets/static/img/apple-touch-icon-180x180.png", "Lambda|Lambda Labs"],
    ["lancium", "https://lancium.com/wp-content/uploads/elementor/thumbs/lancium__logo__tagline__white__blue-r12lc6q6gnsog9zs81y2i3riu9zd8sxf4cjzy0h91c.png", "Lancium", "dark"],
    ["liberty", "https://libertypowerinnovations.com/wp-content/uploads/2023/04/cropped-Liberty-Power-Innovations-Favicon-192x192.png", "Liberty Power Innovations"],
    ["meta", "https://www.meta.com/brand/resources/meta/company-brand/", "Meta|Meta Platforms|Meta (self-build)"],
    ["microsoft", "https://www.microsoft.com/favicon.ico?v2", "Microsoft|MSFT|Microsoft (self-build)"],
    ["nebius", "https://nebius.com/favicon/favicon-96x96.png", "Nebius|NBIS|Nebius (serving Microsoft)"],
    ["nextera", "https://www.nexteraenergy.com/etc.clientlibs/nee-mobility/clientlibs/clientlib-base/resources/favicon.ico", "NextEra Energy"],
    ["nrgy", "https://www.nrg.com/favicon.ico", "NRG Energy|NRG"],
    ["nscale", "https://cdn.prod.website-files.com/6a82f7ca23e97c6371bbf5cf/6a82f7ca23e97c6371bbf788_66851aef2492ff79aa3bd859_favicon-32.png", "Nscale"],
    ["ntt", "https://www.nttdata.com/favicon.ico", "NTT Global Data Centers"],
    ["nvidia", "https://www.nvidia.com/favicon.ico", "NVIDIA|NVDA|NVIDIA DSX|NVIDIA GB300 NVL72"],
    ["oklo", "https://oklo.com/icon.png?df5354acdf191daf", "Oklo"],
    ["openai", "https://openai.com/apple-icon.png?apple-icon.3o0tf8iy4mx7y.png", "OpenAI"],
    ["oracle", "https://www.oracle.com/asset/web/favicons/favicon.ico", "Oracle|ORCL|Oracle Cloud Infrastructure|Oracle (BorderPlex campus)"],
    ["pa-data-centers", "https://images.squarespace-cdn.com/content/v1/67fe4d84fbcd666fea182226/9e9d24d9-df6b-4846-a406-f72c9c965da9/favicon.ico?format=100w", "Pennsylvania Data Center Partners"],
    ["poolside", "https://poolside.ai/favicon/apple-touch-icon.png", "Poolside"],
    ["powerhouse", "https://cdn.prod.website-files.com/65655d30d006b23a39819fe6/658ccf84bf5859f359fe691e_ph-favicon-256.png", "PowerHouse Data Centers"],
    ["proenergy", "https://www.proenergyservices.com/wp-content/themes/proenergyservices/favicon.ico", "ProEnergy"],
    ["propetro", "https://www.propetroservices.com/wp-content/uploads/2023/01/favicon-pp.png", "ProPetro|ProPetro (PROPWR)"],
    ["quanta", "https://www.quantaservices.com/images/favicon.png", "Quanta|Quanta Services"],
    ["related-digital", "https://www.relateddigital.com/wp-content/uploads/2023/06/fav-icon.png", "Related Digital|RELATED"],
    ["riot", "https://www.riotplatforms.com/wp-content/uploads/2026/04/cropped-riot-logo-192x192.webp", "Riot Platforms|RIOT"],
    ["rumble", "https://rumble.com/favicon.ico", "Rumble|RUM Group (Rumble)"],
    ["sb-energy", "https://sbenergy.com/app/themes/sbe-theme/dist/images/apple-touch-icon.png", "SB Energy|SBE"],
    ["sharon-ai", "https://sharonai.com/media/2024/09/cropped-fav-test-192x192.png", "Sharon AI|SHAZ"],
    ["siemens-energy", "https://www.omterra.com/favicon.ico", "Siemens Energy|Siemens Energy (used SGT-800)"],
    ["softbank", "https://group.softbank/themes/custom/sbg/favicon.ico", "SoftBank"],
    ["solaris", "https://irp.cdn-website.com/f809ccf0/site_favicon_16_1658598066850.ico", "Solaris Energy Infrastructure|Solaris"],
    ["spacex", "https://www.spacex.com/assets/favicon-spacex.ico", "SpaceX"],
    ["stack", "https://www.stackinfra.com/wp-content/uploads/2025/04/LogoMark2ColorRGB.png", "STACK Infrastructure|STACK"],
    ["switch", "https://www.switch.com/wp-content/uploads/2022/11/cropped-cropped-Karma_Square-sm-192x192.png", "Switch"],
    ["talen", "https://www.talenenergy.com/wp-content/uploads/2024/06/favicon.png", "Talen Energy"],
    ["tallgrass", "https://www.tallgrass.com/dA/943a5cc8eb7da05348327fad884be834/favicon.ico", "Tallgrass"],
    ["tensorwave", "https://tensorwave.com/favicon/favicon-96x96.png", "TensorWave"],
    ["terawulf", "https://cdn.prod.website-files.com/69cc1149c7144d8f6b6c386a/69cc146e2e87e80b110bafb8_Webclip.png", "TeraWulf|WULF"],
    ["united-rentals", "https://www.unitedrentals.com/themes/custom/urone/favicons/apple-touch-icon.png", "United Rentals"],
    ["vantage", "https://static.datacentermap.com/company/vantage-data-centers/logo.png", "Vantage Data Centers|VANTAGE"],
    ["vertiv", "https://www.vertiv.com/apple-touch-icon.png", "Vertiv"],
    ["vistra", "https://cdn-ilbfedf.nitrocdn.com/cCNHxjYMANxnjJnUBmcCqmSHlJrNjtdQ/assets/images/optimized/rev-0c0e8b9/vistracorp.com/wp-content/uploads/2016/10/cropped-cropped-site-icon-1-192x192.png", "Vistra"],
    ["voltagrid", "https://voltagrid.com/wp-content/themes/VoltaGrid/images/favicons/favicon-96x96.png", "VoltaGrid"],
    ["wartsila", "https://www.wartsila.com/favicon.ico?beb2738ae21dcf48", "Wärtsilä"],
    ["whitefiber", "https://cdn.prod.website-files.com/673bd4e39d0fb4773ffa1054/6785db7db9b651aee4dc9afd_favicon%20(1).png", "WhiteFiber|WYFI"],
    ["williams", "https://www.williams.com/wp-content/uploads/sites/14/2019/11/williams_logo_favicon.jpg?w=108", "Williams|Williams Companies"],
    ["xai", "https://commons.wikimedia.org/wiki/File:XAI-Logo.svg", "xAI|xAI (self-build)"],
  ];

  const normalize = name => name.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
  const byName = new Map();
  for (const [asset, source, names, tone] of brands) {
    const aliases = names.split("|");
    const brand = { asset, source, name: aliases[0], tone };
    for (const name of aliases) byName.set(normalize(name), brand);
  }

  function resolve(name) {
    if (typeof name !== "string") return [];
    const exact = byName.get(normalize(name));
    if (exact) return [exact];
    const parties = name.split(/\s+[/+·]\s+|,\s+/);
    const matches = parties.flatMap(party => byName.get(normalize(party)) || []);
    return [...new Set(matches)].slice(0, 3);
  }

  const assetRoot = new URL("./company-marks/", document.currentScript.src);
  function create(name, size = "inline") {
    const matches = resolve(name);
    if (!matches.length) return null;
    const group = document.createElement("span");
    group.className = "company-marks";
    group.dataset.size = size;
    group.setAttribute("aria-hidden", "true");
    for (const brand of size === "lead" ? matches.slice(0, 1) : matches) {
      const tile = document.createElement("span");
      tile.className = "company-mark";
      tile.dataset.brand = brand.asset;
      tile.dataset.source = brand.source;
      if (brand.tone) tile.dataset.tone = brand.tone;
      tile.title = brand.name;
      const image = document.createElement("img");
      image.alt = "";
      image.decoding = "async";
      image.src = new URL(brand.asset + ".webp", assetRoot).href;
      image.addEventListener("error", () => {
        tile.remove();
        if (!group.childElementCount) {
          group.hidden = true;
          group.dispatchEvent(new Event("company-marks-unavailable"));
        }
      }, { once: true });
      tile.append(image);
      group.append(tile);
    }
    return group;
  }

  function replaceMonogram(monogram, name, size) {
    if (!monogram || monogram.parentElement.querySelector(".company-marks")) return;
    const marks = create(name, size);
    if (!marks) return;
    monogram.replaceWith(marks);
    marks.addEventListener("company-marks-unavailable", () => marks.replaceWith(monogram), { once: true });
  }

  window.companyLogos = { create, replaceMonogram };
})();
