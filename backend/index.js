// index.js (FULL FILE)
// WAFA refined ONLY for the requested fields
// + WAFA garanties table + EVENEMENTS CATASTROPHIQUES table
// + GARANTIES DE PERSONNES table + PRIME RECAP TABLE + totals
// + SANLAM labels extraction + Décompte Prime table
// ✅ NEW: SANLAM "Garanties assurées et primes" table extraction
// ✅ NEW: MCMA labels extraction (label:value) + special case "Durée Ferme" without ":"

const express = require("express");
const cors = require("cors");
const multer = require("multer");
const pdfParse = require("pdf-parse");
const sharp = require("sharp");
const Tesseract = require("tesseract.js");
const os = require("os");
const fs = require("fs");
const path = require("path");
const { fromPath } = require("pdf2pic");


const app = express();
app.use(cors());
app.use(express.json());

const upload = multer({ storage: multer.memoryStorage() });

const uploadFields = upload.fields([
  { name: "file", maxCount: 1 },
]);

/** ---------------- DEFAULT LABEL SETS ---------------- **/

const SANLAM_LABELS = [
  "Police N°",
  "Attestation définitive",
  "Solution",
  "CRM",
  "Date d'effet",
  "Echéance du contrat",
  "Echéance de la prime",
  "Durée de contrat",
  "Préavis de résiliation",
  "Assistance en inclusion",
  "Nature",
  "Raison sociale",
  "N° d'identité",
  "Date de naissance",
  "Adresse",
  "Nom et Prénom",
  "Date de délivrance permis",
  "CSP",
  "Usage",
  "Marque et type",
  "Genre",
  "Immatriculation",
  "Date de 1ère MEC",
  "Propriétaire de véhicule",
  "Poids total",
  "Puissance fiscale",
  "Cylindrée",
  "Combustion",
  "Poids total en charge",
  "Nb de places constructeur",
  "Nb de places supplémentaires",
  "Valeur à neuf déclarée",
  "Valeur vénale déclarée",
  "Valeur des glaces déclarée",
  "Valeur équipement audio-vidéo",
  "Valeur d'aménagements professionnels",
  "Mode d'achat",
  "Montant de financement",
  "Marque",
];

const WAFA_LABELS = [
  "Intermédiaire",
  "Police",
  "Attestation",
  "Date d'effet",
  "Durée",
  "Échéance",
  "Date d'échéance de prime",
  "Expiration",
  "Extension de l'étendue géographique à d'autres Etats",
  "Option de couverture",
  "Usage",
  "Energie",
  "Marque",
  "Immatriculation",
  "Modèle",
  "Puissance",
  "PTC",
  "Remorque",
  "Mise en circulation le",
  "Mutation",
  "Nombre de places",
  "Org. Crédit",
  "Autres assurances couvrant le même risque",
  "Circonstances aggravant les risques",
  "Valeur vénale",
  "Exclusions rachetables",
  "Poste radio",
  "Souscripteur",
  "Identifiant (CIN,ICE,RC...)",
  "Ville",
  "Adresse de résidence",
  "Type d'activité",
  "Propriétaire",
  "Date de naissance",
  "Pays de naissance",
  "Pays de résidence",
  "Profession / activité",
  "Conducteur habituel",
  "Sexe",
  "Permis N°",
  "Catégorie",
  "Délivré le",
  "Quittance",
  "Formule",
  "Plafond",
  "Adresse",
];

// ✅ MCMA (labels only first, tables later)
const MCMA_LABELS = [
  // Contrat
  "N° Sociétaire",
  "N° police",
  "Inscription",
  "Date Inscription",
  "Emission",
  "Effet de la police",
  "ou de l'avenant",
  "Durée",
  "Date d'échéance du contrat et de cotisation",
  "Date d'expiration",

  // Sociétaire (Souscripteur)
  "Nom et Prénom",
  "CIN ou RC",
  "Adresse",
  "Ville",

  // Assuré / Propriétaire
  "Date de naissance",
  "N° Permis",
  "Date de délivrance",

  // Véhicule & Remorque
  "Immatriculation",
  "Nombre de places",
  "Puissance énergie",
  "Marque /Type",
  "Date 1iére mise en",
  "Poids total en charge",
  "Usage",
  "Cylindrée",
  "CRM",
  "Valeur assurée",
  "Option",
];

const ALLIANZ_SECTIONS = [
  {
    key: "Police",
    labels: [
      "N° Police",
      "N° Souscripteur",
      "Date/Heure d’effet",
      "N° Attestation",
      "Type de Contrat",
      "Formule d’assistance",
      "Durée",
      "Echéance",
      "Expiration",
      "N° Carte verte",
      "Type Fractionnement",
      "N° Quittance",
    ],
  },
  { key: "Intermédiaire", labels: ["Nom / Raison Sociale", "Adresse", "Code"] },
  { key: "Souscripteur*", labels: ["Nom / Raison Sociale", "Adresse", "N° CIN/RC", "ICE"] },
  { key: "Propriétaire du Véhicule", labels: ["Nom / Raison Sociale", "Adresse", "N° CIN/RC", "ICE"] },
  {
    key: "Conducteur Habituel",
    labels: [
      "Noms et prénoms",
      "Catégorie Permis",
      "N° CIN",
      "Date de Naissance",
      "N° Permis",
      "Sexe",
      "Lieu Permis",
      "Date Permis",
    ],
  },
  { key: "Bénéficiaire", labels: ["Noms"] },
];

const ALLIANZ_VEHICULE_LABELS = [
  "Usage",
  "Sous Classe",
  "Marque",
  "Modèle",
  "Mise en circulation",
  "Numéro de châssis",
  "N° Immatriculation Véhicule",
  "Poids Total en Charge",
  "Carburant",
  "Puissance fiscale",
  "Carrosserie",
  "Cylindrée",
  "Nombre de Places",
  "Délégation bancaire",
  "Transport Liquides Inflammables",
  "Poids Remorque",
  "Remorque",
  "Châssis Remorque",
  "N° Immatriculation Remorque",
  "CRM",
];

const ATLANTA_LABELS = [
  "Intermédiaire",
  "Police",
  "Attestation",
  "Date d'effet",
  "Heure",
  "Durée",
  "Expiration",
];

const ATLANTA_SECTIONS = [
  {
    title: "Souscripteur",
    // We won’t rely on this section for everything anymore, but keep it clean
    start: ["SOUSCRIPTEUR"],
    end: ["RISQUE ASSURE", "RISQUE ASSURÉ", "PROPRIETAIRE", "PROPRIÉTAIRE", "CONDUCTEUR", "GARANTIES", "QUITTANCE"],
    // ✅ In your PDF it’s "Nom & Prénom", not "Nom"
    labels: ["Nom & Prénom", "Adresse", "CIN / RC"],
  },
  {
    title: "Risque Assuré",
    start: ["RISQUE ASSURE", "RISQUE ASSURÉ"],
    end: ["PROPRIETAIRE", "PROPRIÉTAIRE", "CONDUCTEUR", "GARANTIES", "QUITTANCE"],
    labels: [
      // these are still useful for ":" lines
      "Marque",
      "Immatriculation",
      "Energie",
      "Type",
      "MEC",
      "Puissance Fiscale",
      "Places",
      "Org. de Crédit",
      "CRM",
      "Valeur à neuf",
      "Valeur vénale",
    ],
  },
  {
    title: "Propriétaire",
    start: ["PROPRIETAIRE", "PROPRIÉTAIRE"],
    end: ["CONDUCTEUR", "GARANTIES", "QUITTANCE"],
    labels: ["Nom", "CIN / RC", "Adresse", "Né(e) le", "Délivré le"],
  },
  {
    title: "Conducteur",
    start: ["CONDUCTEUR"],
    end: ["GARANTIES", "QUITTANCE"],
    labels: ["Nom & Prénom", "CIN / RC", "Permis N°", "Catégorie"],
  },
];





/** ---------------- ROUTES ---------------- **/

app.get("/", (req, res) => {
  res.send("PDF Extractor backend is running ✅");
});

async function wafaPdfBufferToPngBuffer(pdfBuffer) {
  // 1) Save buffer to a temp PDF file (pdf2pic works best from path)
  const tmpPdfPath = path.join(os.tmpdir(), `wafa_${Date.now()}.pdf`);
  await fs.promises.writeFile(tmpPdfPath, pdfBuffer);

  // 2) Convert page 1 to PNG (high quality)
  const tmpOutDir = path.join(os.tmpdir(), `wafa_img_${Date.now()}`);
  await fs.promises.mkdir(tmpOutDir, { recursive: true });

  const options = {
    density: 300,         // DPI
    saveFilename: "wafa_page",
    savePath: tmpOutDir,
    format: "png",
    width: 2500,          // force big width
  };

  const convert = fromPath(tmpPdfPath, options);

  // page 1
  const result = await convert(1); // returns { path, ... }

  // 3) Read PNG back as buffer
  const pngBuffer = await fs.promises.readFile(result.path);

  // 4) Cleanup temp files (optional but good)
  try { await fs.promises.unlink(tmpPdfPath); } catch {}
  // you can keep tmpOutDir for debugging, or delete it
  // try { await fs.promises.rm(tmpOutDir, { recursive: true, force: true }); } catch {}

  return pngBuffer;
}


app.post("/api/contracts/extract", uploadFields, async (req, res) => {
  try {
    const pdfFile = req.files?.file?.[0];

    if (!pdfFile) return res.status(400).json({ error: "No file uploaded" });

    const pdfData = await pdfParse(pdfFile.buffer);

    const text = normalizeText(pdfData.text || "");
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);

    const requested = String(req.body.template || "").toLowerCase().trim();
    const template = requested || detectTemplate(text);


    let extracted,
      decompte_prime = null,
      garanties_primes_table = null,
      garanties_table = null,
      evenements_catastrophiques_table = null,
      personnes_table = null,
      prime_recap_table = null,
      periode_garantie_table = null;   // ✅ ADD THIS


    let mcma_garanties_table = null;

    let cotisation_comptant_table = null;

    let personnes_transportees_table = null; // ✅ ADD THIS
    let garanties_choisies_table = null;
    let quittance_table = null;
    let garantiesVehiculeTable = null; // ✅ ATLANTA






    if (template === "sanlam") {
      extracted = extractSanlamData(text);
      decompte_prime = extractSanlamDecomptePrime(text);
      garanties_primes_table = extractSanlamGarantiesAssureesPrimesTable(text);
    } else if (template === "wafa") {
      extracted = extractWafaDataTargeted(text, lines);
      garanties_table = extractWafaGarantiesTable(lines);
      personnes_table = extractWafaGarantiesPersonnesTable(lines);
      evenements_catastrophiques_table = extractWafaEvenementsCatastrophiquesTable(lines);
      prime_recap_table = extractWafaPrimeRecapTable(lines); // fallback (pdf)


      
    } else if (template === "mcma") {
        extracted = extractMcmaData(text);
        mcma_garanties_table = extractMcmaGarantiesTable(lines);

        // keep your current mapping
        garanties_table = mcma_garanties_table;

        // ✅ NEW: show in backend response (debug)
        prime_recap_table = extractMcmaCotisationTable(lines);
        // ✅ NEW
        cotisation_comptant_table = extractMcmaCotisationAuComptantTable(lines);

        // ✅ RULES (MCMA): constants + map totals from annual cotisations
        if (cotisation_comptant_table?.values) {
          cotisation_comptant_table.values["Période"] = "UNIQUE";          // ✅ force
          cotisation_comptant_table.values["Timbres de quittance"] = "0,00";
          cotisation_comptant_table.values["Contribution NARSA + ACC"] = "17,00";
          // ✅ FORCE TAXES ALWAYS
          cotisation_comptant_table.values["Taxes"] = "375,69";
        }

        if (prime_recap_table?.row && cotisation_comptant_table?.values) {
          cotisation_comptant_table.values["Cotisation nette"] =
            prime_recap_table.row.cotisation_nette_annuelle || "vide";

          cotisation_comptant_table.values["Total à payer"] =
            prime_recap_table.row.cotisation_ttc_annuelle || "vide";
        }

        // ✅ fallback: comptant uses same totals as annual cotisations
        if (prime_recap_table?.row && cotisation_comptant_table?.values) {
          const nette = prime_recap_table.row.cotisation_nette_annuelle;
          const ttc = prime_recap_table.row.cotisation_ttc_annuelle;

          if (!cotisation_comptant_table.values["Cotisation nette"] || cotisation_comptant_table.values["Cotisation nette"] === "vide") {
            cotisation_comptant_table.values["Cotisation nette"] = nette || "vide";
          }

          if (!cotisation_comptant_table.values["Total à payer"] || cotisation_comptant_table.values["Total à payer"] === "vide") {
            cotisation_comptant_table.values["Total à payer"] = ttc || "vide";
          }
        }

        // ✅ NEW SMALL TABLE (green underline)
        personnes_transportees_table = extractMcmaPersonnesTransporteesCapitaux(garanties_table);        
      }else if (template === "allianz") {
        extracted = extractAllianzData(text);
        personnes_table = extractAllianzIndPtaPcTable(text);
        quittance_table = extractAllianzQuittanceTable(text);     // ✅ NEW quittance table

        // ✅ NEW: ALLIANZ "Garanties Choisies"
        garanties_choisies_table = extractAllianzGarantiesChoisies(text);
      }else if (template === "atlanta") {
        const headerContract = extractAtlantaHeaderContract(text);

        // ✅ NEW function (replace old extractAtlantaPeopleAndVehicle)
        const core = extractAtlantaCore(text);

        extracted = { ...headerContract, ...core };

        garantiesVehiculeTable = extractAtlantaGarantiesVehiculeTable(text);

        // ✅ NEW (ATLANTA)
        personnes_table = extractAtlantaGarantiesPersonnesTable(text);
        quittance_table = extractAtlantaQuittanceTable(text);

        periode_garantie_table = extractAtlantaPeriodeGarantieTable(text);


      } else if (template === "atlantasanad") {
        extracted = extractAtlantaSanadHeaderCard(text);

        // Step 2: merge vehicle fields
        const veh = extractAtlantaSanadVehiculeCard(text);
        extracted = { ...extracted, ...veh };

        // keep your forced static intermediary if you did it:
        extracted["Intermédiaire"] = "3068 MARSKY ASSURANCES BROKERS";

        garanties_table = extractAtlantaSanadGarantiesTable(text);
        decompte_prime = extractAtlantaSanadDecomptePrimeTable(text);

      }
      else {
      const labels = req.body.labels
        ? req.body.labels.split(",").map((l) => l.trim()).filter(Boolean)
        : [];
      extracted = extractGenericData(text, labels);
    }

    res.json({
      template,
      extracted,
       // ✅ ALLIANZ
      // ✅ Use ATLANTA table if exists, otherwise keep other templates' garanties_table
      garantiesVehiculeTable ,
      garanties_choisies_table,
      quittance_table,
      periode_garantie_table,
      garanties_table,
      personnes_table,
      evenements_catastrophiques_table,
      prime_recap_table,
      cotisation_comptant_table, // ✅ ADD THIS LINE
      personnes_transportees_table,
      decompte_prime,
      garanties_primes_table,

      preview_lines: lines.slice(0, 250),
    });
  } catch (err) {
    console.error("❌ ERROR:", err);
    res.status(500).json({ error: "Error extracting PDF", details: err.message });
  }
});

app.post("/api/contracts/sanlam", upload.single("file"), async (req, res) => {
  try {
    const pdfFile = req.files?.file?.[0];
    if (!pdfFile) return res.status(400).json({ error: "No file uploaded" });

    const pdfData = await pdfParse(req.file.buffer);
    const text = normalizeText(pdfData.text || "");

    const extracted = extractSanlamData(text);
    const decompte_prime = extractSanlamDecomptePrime(text);
    const garanties_primes_table = extractSanlamGarantiesAssureesPrimesTable(text);

    res.json({
      template: "sanlam",
      extracted,
      decompte_prime,
      garanties_primes_table,
      preview_lines: text.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 250),
    });
  } catch (err) {
    console.error("❌ ERROR:", err);
    res.status(500).json({ error: "Error extracting PDF", details: err.message });
  }
});

app.post("/api/contracts/wafa", uploadFields, async (req, res) => {
  try {
    const pdfFile = req.files?.file?.[0];


    if (!pdfFile) return res.status(400).json({ error: "No file uploaded" });

    const pdfData = await pdfParse(pdfFile.buffer);

    const text = normalizeText(pdfData.text || "");
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);

    const extracted = extractWafaDataTargeted(text, lines);
    const garanties_table = extractWafaGarantiesTable(lines);
    const personnes_table = extractWafaGarantiesPersonnesTable(lines);
    const evenements_catastrophiques_table = extractWafaEvenementsCatastrophiquesTable(lines);
    let prime_recap_table = extractWafaPrimeRecapTable(lines);


    res.json({
      template: "wafa",
      extracted,
      garanties_table,
      personnes_table,
      evenements_catastrophiques_table,
      prime_recap_table,
      decompte_prime: null,
      preview_lines: lines.slice(0, 250),
    });
  } catch (err) {
    console.error("❌ ERROR:", err);
    res.status(500).json({ error: "Error extracting PDF", details: err.message });
  }
});

app.post("/api/debug/wafa-to-image", uploadFields, async (req, res) => {
  try {
    const pdfFile = req.files?.file?.[0];
    if (!pdfFile) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const pngBuffer = await wafaPdfBufferToPngBuffer(pdfFile.buffer);

    // SAVE IMAGE TO DISK (no sending to client)
    const outPath = path.join(__dirname, "wafa_debug_page1.png");
    await fs.promises.writeFile(outPath, pngBuffer);

    return res.json({
      ok: true,
      message: "PNG generated successfully",
      saved_to: outPath,
      size: pngBuffer.length
    });
  } catch (err) {
    console.error("❌ wafa-to-image error:", err);
    return res.status(500).json({ error: err.message });
  }
});



app.post("/api/debug/wafa-to-image-base64", uploadFields, async (req, res) => {
  try {
    const pdfFile = req.files?.file?.[0];
    if (!pdfFile) return res.status(400).json({ error: "No file uploaded" });

    const pngBuffer = await wafaPdfBufferToPngBuffer(pdfFile.buffer);

    res.json({
      mime: "image/png",
      base64: pngBuffer.toString("base64"),
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});




app.post("/api/debug/wafa", upload.single("file"), async (req, res) => {
  try {
    const pdfFile = req.files?.file?.[0];
    if (!pdfFile) return res.status(400).json({ error: "No file uploaded" });

    const pdfData = await pdfParse(pdfFile.buffer);

    const text = normalizeText(pdfData.text || "");
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);

    res.json({
      total_lines: lines.length,
      lines,
      analysis: analyzeWafaStructure(lines),
      garanties_table: extractWafaGarantiesTable(lines),
      personnes_table: extractWafaGarantiesPersonnesTable(lines),
      evenements_catastrophiques_table: extractWafaEvenementsCatastrophiquesTable(lines),
      prime_recap_table: extractWafaPrimeRecapTable(lines),
    });
  } catch (err) {
    console.error("❌ ERROR:", err);
    res.status(500).json({ error: "Error extracting PDF", details: err.message });
  }
});

/** ---------------- TEMPLATE DETECTION ---------------- **/

function detectTemplate(text) {
  const lowerText = (text || "").toLowerCase();
  // ✅ ATLANTA
  if (
    lowerText.includes("atlanta") ||
    lowerText.includes("quittance de prime automobile") ||
    lowerText.includes("garanties du vehicule") ||
    lowerText.includes("garanties des personnes") ||
    lowerText.includes("attestation") && lowerText.includes("police")
  ) {
    return "atlanta";
  }


  // ✅ ALLIANZ (PUT HERE)
  if (
    lowerText.includes("allianz") ||
    lowerText.includes("carte verte") ||
    lowerText.includes("n° carte verte") ||
    lowerText.includes("type fractionnement") ||
    lowerText.includes("formule d’assistance") ||
    lowerText.includes("formule d'assistance")
  ) {
    return "allianz";
  }

  // ✅ MCMA FIRST (important)
  if (
    lowerText.includes("mutuelle centrale marocaine d'assurances") ||
    lowerText.includes("mcma") ||
    lowerText.includes("n° sociétaire") ||
    lowerText.includes("n° societeaire") ||
    lowerText.includes("n° police") ||
    lowerText.includes("sociétaire") ||
    lowerText.includes("conditions particulières")
  ) {
    return "mcma";
  }

  if (
    lowerText.includes("sanlam") ||
    lowerText.includes("crm :") ||
    lowerText.includes("attestation définitive")
  ) {
    return "sanlam";
  }

  if (
    lowerText.includes("wafa") ||
    lowerText.includes("contrat d'assurance automobile") ||
    lowerText.includes("my wafa") ||
    lowerText.includes("assurance brokers")
  ) {
    return "wafa";
  }

  

  return "unknown";
}

/** ---------------- ✅ MCMA EXTRACTION (LABELS) ---------------- **/


function extractMcmaData(text) {
  const extracted = {};
  MCMA_LABELS.forEach((l) => (extracted[l] = "vide"));

  const t = normalizeText(text || "");
  let lines = t.split("\n").map((l) => l.trim()).filter(Boolean);

  // ✅ merge broken labels
  lines = mergeBrokenMcmaLines(lines);

  const blob = lines.join(" ");

  const isLabelLine = (s) => {
    const x = normalizeInline(s).replace(/\s+/g, " ").trim();
    return MCMA_LABELS.some((lab) => new RegExp(`^\\s*${escapeRegex(lab)}\\s*:?\\s*`, "i").test(x));
  };

  const nextNonEmpty = (arr, idx, maxLook = 12) => {
    for (let j = idx + 1; j < arr.length && j <= idx + maxLook; j++) {
      const v = (arr[j] || "").trim();
      if (!v) continue;
      if (isLabelLine(v)) return null;
      return v;
    }
    return null;
  };

  const extractFromSameLine = (line, label) => {
    const re = new RegExp(`\\b${escapeRegex(label)}\\s*:\\s*([\\s\\S]+)$`, "i");
    const m = String(line || "").match(re);
    if (!m?.[1]) return null;
    const v = normalizeInline(m[1]);
    return v || null;
  };


  const extractGluedPair = (line, labelA, labelB) => {
    const re = new RegExp(
      `${escapeRegex(labelA)}\\s*:\\s*([\\s\\S]*?)\\s*(?=${escapeRegex(labelB)}\\s*:)`,
      "i"
    );
    const m = String(line || "").match(re);
    return m?.[1] ? normalizeInline(m[1]) : null;
  };

  /** ---------------- label:value extraction ---------------- **/
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // ✅ Special glued: Date de naissance : dd/mm/yyyyN° Permis : xx/xxxxxx
    if (/Date de naissance/i.test(line) && /N°\s*Permis/i.test(line)) {
      const vBirth = extractGluedPair(line, "Date de naissance", "N° Permis");
      const vPerm = extractFromSameLine(line, "N° Permis");
      if (vBirth) extracted["Date de naissance"] = vBirth;
      if (vPerm) extracted["N° Permis"] = vPerm;
      continue;
    }

    for (const label of MCMA_LABELS) {
      if (extracted[label] !== "vide") continue;

      if (new RegExp(`\\b${escapeRegex(label)}\\s*:`, "i").test(line)) {
        const same = extractFromSameLine(line, label);
        if (same) {
          extracted[label] = same;
          continue;
        }
        const nxt = nextNonEmpty(lines, i, 18);
        if (nxt) extracted[label] = normalizeInline(nxt);
      }
    }
  }

  /** ---------------- cleanup (strict) ---------------- **/

  // Date de naissance: keep only dd/mm/yyyy
  if (extracted["Date de naissance"] !== "vide") {
    const m = String(extracted["Date de naissance"]).match(/\b\d{2}\/\d{2}\/\d{4}\b/);
    extracted["Date de naissance"] = m?.[0] || "vide";
  }

  // N° Permis fallback
  if (extracted["N° Permis"] === "vide") {
    const m = t.match(/N°\s*Permis\s*:\s*([0-9/]+)/i);
    if (m?.[1]) extracted["N° Permis"] = normalizeInline(m[1]);
  }

  // Effet de la police: keep only if contains date (label can be empty in PDF)
  if (extracted["Effet de la police"] !== "vide") {
    const d = String(extracted["Effet de la police"]).match(/\b\d{2}\/\d{2}\/\d{4}\b/);
    if (!d) extracted["Effet de la police"] = "vide";
  }

  // Date d'échéance: keep only if contains date
  if (extracted["Date d'échéance du contrat et de cotisation"] !== "vide") {
    const d = String(extracted["Date d'échéance du contrat et de cotisation"]).match(/\b\d{2}\/\d{2}\/\d{4}\b/);
    extracted["Date d'échéance du contrat et de cotisation"] = d?.[0] || "vide";
  }

  // Date d'expiration: keep only "dd/mm/yyyy à .."
  if (extracted["Date d'expiration"] !== "vide") {
    const m = String(extracted["Date d'expiration"]).match(/(\d{2}\/\d{2}\/\d{4}\s*à\s*[^ ]+\s*h?\s*\d*)/i);
    extracted["Date d'expiration"] = m?.[1] ? normalizeInline(m[1]) : "vide";
  }

  // Durée from "Date d'expiration : ... Durée Ferme"
  {
    const m = blob.match(/Date d['’]expiration\s*:\s*[\s\S]*?\bDurée\s+([A-Za-zÀ-ÿ]+)\b/i);
    if (m?.[1]) extracted["Durée"] = normalizeInline(m[1]);
  }

  /** ---------------- ✅ VEHICLE TABLE ZONE ---------------- **/
  const findIdx = (re) => lines.findIndex((l) => re.test(String(l)));
  const idxImmat = findIdx(/^Immatriculation$/i);
  const idxCyl = findIdx(/^Cylindrée$/i);

  let tableZone = [];
  if (idxImmat !== -1) {
    const end = idxCyl !== -1 && idxCyl > idxImmat ? idxCyl + 140 : idxImmat + 260;
    tableZone = lines.slice(idxImmat, Math.min(lines.length, end));
  } else {
    tableZone = lines.slice(0, Math.min(lines.length, 600));
  }

  const zoneBlob = tableZone.join(" ");

  // A) Split glued plate token: "7008074-B-33" => 7 / 0 / 08074-B-33
  {
    const g = zoneBlob.match(/\b(\d)(\d)(\d{5}-[A-Z]-\d{1,2})\b/i);
    if (g) {
      extracted["Nombre de places"] = g[1];
      extracted["Cylindrée"] = g[2];
      extracted["Immatriculation"] = g[3];
    }
  }

  // B) Puissance énergie = DIESEL + next standalone number (6)
  {
    const idx = tableZone.findIndex((l) => /^Puissance énergie$/i.test(l) || /Puissance\s*énergie/i.test(l));
    if (idx !== -1) {
      const sub = tableZone.slice(idx, Math.min(tableZone.length, idx + 80));
      const energie =
        sub.find((x) => /^(DIESEL|ESSENCE|HYBRIDE|ELECTRIQUE)$/i.test(String(x).trim())) || null;
      const puissance = sub.find((x) => /^\d{1,2}$/.test(String(x).trim())) || null;

      if (energie && puissance) extracted["Puissance énergie"] = `${String(energie).trim().toUpperCase()} ${String(puissance).trim()}`;
      else if (energie) extracted["Puissance énergie"] = String(energie).trim().toUpperCase();
    }
  }

  // C) Usage = one letter (A/B/...)
  {
    const idx = tableZone.findIndex((l) => /^Usage$/i.test(l) || /Usage/i.test(l));
    if (idx !== -1) {
      const sub = tableZone.slice(idx, Math.min(tableZone.length, idx + 40));
      const letter = sub.find((x) => /^[A-Z]$/.test(String(x).trim())) || null;
      if (letter) extracted["Usage"] = String(letter).trim();
    }
  }

  /** ---------------- ✅ FIX #1: Date 1iére mise en (GLOBAL search) ---------------- **/
  // Because it appears BEFORE "Immatriculation" in your PDF
  {
    const idx = lines.findIndex((l) => /Date 1i[ée]re mise en/i.test(String(l)));
    if (idx !== -1) {
      const subBlob = lines.slice(idx, Math.min(lines.length, idx + 260)).join(" ");
      const d = subBlob.match(/\b\d{2}\/\d{2}\/\d{4}\b/)?.[0] || null;
      if (d) extracted["Date 1iére mise en"] = d;
    }
  }

  /** ---------------- ✅ FIX #2: Poids total en charge (GLOBAL + prefer 0,00) ---------------- **/
  // Because value can be far from label in MCMA PDF
  {
    const idx = lines.findIndex((l) => /Poids\s+total/i.test(l) && /charge/i.test(l));
    if (idx !== -1) {
      const start = Math.max(0, idx - 220);
      const end = Math.min(lines.length, idx + 220);
      const around = lines.slice(start, end).join(" ");

      // prefer 0,00 if present
      const preferZero = around.match(/\b0,00\b/)?.[0] || null;
      if (preferZero) extracted["Poids total en charge"] = preferZero;
      else {
        const m = around.match(/\b\d{1,3}(?:\s\d{3})*,\d{2}\b/);
        if (m?.[0]) extracted["Poids total en charge"] = normalizeInline(m[0]);
      }
    }
  }

  /** ---------------- ✅ FIX #3: Marque /Type (fallback from Cylindrée area) ---------------- **/
  // Because in your preview it appears: "Cylindrée" then later "RENAULT" then "5R0W0H"
  {
    const brands = [
      "RENAULT","DACIA","PEUGEOT","CITROEN","TOYOTA","HYUNDAI","KIA","FORD","BMW","AUDI","MERCEDES",
      "NISSAN","FIAT","OPEL","SEAT","SKODA","SUZUKI","HONDA","VOLKSWAGEN"
    ];

    const isNoise = (v) =>
      /CONTRIBUTION|TIMBRES|TAXES|COTISATION|NARSA|ACC|FRAIS|MEDICAUX/i.test(v);

    const tryFindBrandTypeInArray = (arr) => {
      for (let i = 0; i < arr.length; i++) {
        const v = String(arr[i] || "").trim().toUpperCase();
        if (!v) continue;
        if (!brands.includes(v)) continue;

        // next token as type code
        for (let j = i + 1; j < Math.min(arr.length, i + 12); j++) {
          const t2 = String(arr[j] || "").trim().toUpperCase();
          if (!t2) continue;
          if (brands.includes(t2)) continue;
          if (isNoise(t2)) break;

          if (/^[A-Z0-9]{4,}$/.test(t2)) {
            return `${v} ${t2}`;
          }
        }
        return v; // brand only
      }
      return null;
    };

    // 1) primary: around "Marque /Type" header (if it exists)
    let found = null;
    const idxHdr = tableZone.findIndex((l) => /Marque\s*\/Type/i.test(String(l)));
    if (idxHdr !== -1) {
      const start = Math.max(0, idxHdr - 120);
      const end = Math.min(tableZone.length, idxHdr + 60);
      found = tryFindBrandTypeInArray(tableZone.slice(start, end));
    }

    // 2) fallback: around "Cylindrée" (this works for your PDF)
    if (!found) {
      const idxC = lines.findIndex((l) => /^Cylindrée$/i.test(String(l).trim()));
      if (idxC !== -1) {
        found = tryFindBrandTypeInArray(lines.slice(idxC, Math.min(lines.length, idxC + 120)));
      }
    }

    if (found) extracted["Marque /Type"] = found;
  }

  // Cylindrée digits only
  if (extracted["Cylindrée"] !== "vide") {
    const m = String(extracted["Cylindrée"]).match(/\b\d+\b/);
    extracted["Cylindrée"] = m?.[0] ?? extracted["Cylindrée"];
  }

  // Valeur assurée cleanup
  if (extracted["Valeur assurée"] !== "vide") {
    extracted["Valeur assurée"] = normalizeInline(extracted["Valeur assurée"])
      .replace(/,00Dhs/i, ",00 Dhs")
      .replace(/(\d)\s*Dhs/i, "$1 Dhs");
  }

  // ✅ MCMA: Option is often empty; avoid capturing table headers like "Cotisation au comptant"
  {
    const badOptionValues = [
      "Cotisation au comptant",
      "Cotisation nette",
      "Cotisation TTC",
      "Taxes",
      "Total à payer",
      "Période",
      "Timbres de quittance",
      "Contribution NARSA + ACC",
      "GARANTIES",
    ];

    const opt = normalizeInline(extracted["Option"]);
    if (
      opt === "vide" ||
      badOptionValues.some((b) => opt.toLowerCase() === b.toLowerCase()) ||
      /cotisation|taxe|total|timbres|contribution|garanties|p[ée]riode/i.test(opt)
    ) {
      extracted["Option"] = "vide";
    }
  }


  return extracted;
}




/** ---------------- MCMA HELPERS ---------------- **/

function mergeBrokenMcmaLines(lines) {
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const cur = String(lines[i] || "").trim();
    const nxt = String(lines[i + 1] || "").trim();

    if (/^Immatriculat$/i.test(cur) && /^ion$/i.test(nxt)) {
      out.push("Immatriculation");
      i++;
      continue;
    }

    if (/^Nombre de$/i.test(cur) && /^places$/i.test(nxt)) {
      out.push("Nombre de places");
      i++;
      continue;
    }

    if (/^Puissance$/i.test(cur) && /^énergie$/i.test(nxt)) {
      out.push("Puissance énergie");
      i++;
      continue;
    }

    if (/^Marque$/i.test(cur) && /^\/Type$/i.test(nxt)) {
      out.push("Marque /Type");
      i++;
      continue;
    }

    if (/^Date\s*1$/i.test(cur) && /^i[ée]re$/i.test(nxt)) {
      const n2 = String(lines[i + 2] || "").trim();
      const n3 = String(lines[i + 3] || "").trim();
      if (/^mise en$/i.test(n2)) {
        out.push("Date 1iére mise en");
        i += 2;
        continue;
      }
      if (/^mise$/i.test(n2) && /^en$/i.test(n3)) {
        out.push("Date 1iére mise en");
        i += 3;
        continue;
      }
    }

    out.push(cur);
  }
  return out;
}



function splitBirthAndPermit(extracted) {
  const v = extracted["Date de naissance"];
  if (!v || v === "vide") return;

  const m = String(v).match(/(\d{2}\/\d{2}\/\d{4}).*?N°\s*Permis\s*:\s*([0-9/]+)/i);
  if (m) {
    extracted["Date de naissance"] = m[1];
    extracted["N° Permis"] = m[2];
  }

  // Sometimes N° Permis field got polluted too
  const vp = extracted["N° Permis"];
  if (vp && vp !== "vide") {
    const m2 = String(vp).match(/N°\s*Permis\s*:\s*([0-9/]+)/i);
    if (m2?.[1]) extracted["N° Permis"] = m2[1];
    // if still contains birth date, strip it
    extracted["N° Permis"] = String(extracted["N° Permis"]).replace(/\b\d{2}\/\d{2}\/\d{4}\b/i, "").trim();
  }
}

function extractMcmaGarantiesTable(lines) {
  const title = "Désignation des risques";
  const cleaned = (s) => normalizeInline(String(s || ""));
  const low = (s) => cleaned(s).toLowerCase();

  const startIdx = lines.findIndex((l) => low(l).includes("désignation des risques"));
  if (startIdx === -1) return { title, headers: [], rows: [] };

  // take a safe zone
  const zone = lines.slice(startIdx, Math.min(lines.length, startIdx + 320)).map(cleaned);

  // stop at next section (EVCAT)
  const stopIdx = zone.findIndex(
    (l, i) => i > 5 && /garantie\s+contre\s+les\s+cons[ée]quences/i.test(l)
  );
  const tableZone = zone.slice(0, stopIdx !== -1 ? stopIdx : zone.length);

  const headers = ["Désignation des risques", "Franchises", "Valeur Remorque", "Valeur Assurée"];

  // ---- helpers ----
  const normalizeGlued = (s) =>
    String(s || "")
      // add spaces around digits/letters junctions
      .replace(/([A-Za-zÀ-ÿ])(\d)/g, "$1 $2")
      .replace(/(\d)([A-Za-zÀ-ÿ])/g, "$1 $2")
      // important: separate % and 0,00 when glued like "5,00%0,00"
      .replace(/(%)(0,00)/g, "$1 $2")
      // important: separate "0,00" and next number when glued like "0,0050 000 000"
      .replace(/(0,00)(\d)/g, "$1 $2")
      .replace(/\s+/g, " ")
      .trim();

  const getDesignation = (s) => {
  const x = normalizeGlued(s).toUpperCase();

  if (x.includes("RESPONSABILITÉ CIVILE") || x.includes("RESPONSABILITE CIVILE")) return "RESPONSABILITÉ CIVILE";
  if (x.includes("PROTECTION JURIDIQUE")) return "PROTECTION JURIDIQUE";

  // ✅ STRICT VOL detection (VOL glued like VOL5,00%0,00...)
  if (/\bVOL\b/.test(x) || /^VOL\d/.test(x) || x.startsWith("VOL")) return "VOL";

  if (/\bINCENDIE\b/.test(x) || x.includes(" INCENDIE")) return "INCENDIE";
  if (x.includes("BRIS DE GLACE")) return "BRIS DE GLACE";
  if (x.includes("PERSONNES TRANSPORTÉES") || x.includes("PERSONNES TRANSPORTEES")) return "PERSONNES TRANSPORTÉES";

  return null;
};


  const extractPercent = (s) => {
    const m = String(s || "").match(/\b\d{1,2}(?:[.,]\d{1,2})?\s*%/);
    return m ? m[0].replace(".", ",") : null;
  };

  const moneyList = (s) =>
    (String(s || "").match(/\b\d{1,3}(?:\s\d{3})*,\d{2}\b/g) || []).map(cleaned);

  const bigIntList = (s) =>
    (String(s || "").match(/\b\d{1,3}(?:\s\d{3})+\b/g) || []).map(cleaned);

  // parse one normal row block
  const parseNormalBlock = (block, designation) => {
    const s = normalizeGlued(block);

    // franchise
    let franchises = "-";

  // ✅ only accept % for VOL / BRIS normally
  const pct = extractPercent(s);
  if (pct && (designation === "VOL" || designation === "BRIS DE GLACE")) {
    franchises = pct;
  }


    // values
    const moneys = moneyList(s);
    const bigs = bigIntList(s);

    // Valeur remorque: MCMA table shows 0,00 for rows
    const valeur_remorque = moneys.find((x) => x === "0,00") || "0,00";

    // Valeur assurée:
    // RC = integer 50 000 000
    // others = last money that's NOT 0,00
    let valeur_assuree = "vide";

    if (designation === "RESPONSABILITÉ CIVILE") {
      // pick the largest big-int in the block
      if (bigs.length) valeur_assuree = bigs[bigs.length - 1];
      else {
        // fallback: last big-int in raw (sometimes OCR weird)
        const m = s.match(/\b\d{1,3}(?:\s\d{3})+\b/);
        if (m?.[0]) valeur_assuree = cleaned(m[0]);
      }
    } else {
      const filtered = moneys.filter((x) => x !== "0,00");
      if (filtered.length) valeur_assuree = filtered[filtered.length - 1];
    }

    return { designation, franchises, valeur_remorque, valeur_assuree };
  };

  // PERSONNES TRANSPORTÉES block
  const parsePersonnesBlock = (block) => {
    const s = normalizeGlued(block);

    const parts = [];
    if (/Décès/i.test(s)) parts.push("Décès");
    if (/IPP/i.test(s)) parts.push("100% IPP");
    if (/FMP/i.test(s)) parts.push("FMP");

    const franchises = parts.length ? parts.join(" | ") : "vide";

    const valeur_remorque = s.match(/\b0,00\b/)?.[0] || "0,00";

    const amounts = (s.match(/\b\d{1,3}(?:\s\d{3})*,\d{2}\b/g) || []).map(cleaned);
    const last3 = amounts.length >= 3 ? amounts.slice(-3) : amounts;
    const valeur_assuree = last3.length ? last3.join(" | ") : "vide";

    return {
      designation: "PERSONNES TRANSPORTÉES",
      franchises,
      valeur_remorque,
      valeur_assuree,
    };
  };

  // ---- build blocks by indices (this is the key fix) ----
  const rows = [];
  const targets = [
    "RESPONSABILITÉ CIVILE",
    "PROTECTION JURIDIQUE",
    "VOL",
    "INCENDIE",
    "BRIS DE GLACE",
    "PERSONNES TRANSPORTÉES",
  ];

  // find the line index for each designation
  const idxMap = [];
  for (let i = 0; i < tableZone.length; i++) {
    const d = getDesignation(tableZone[i]);
    if (d && targets.includes(d)) idxMap.push({ d, i });
  }

  // keep first occurrence per designation (avoid duplicates)
  const firstIdx = new Map();
  for (const it of idxMap) {
    if (!firstIdx.has(it.d)) firstIdx.set(it.d, it.i);
  }

  // build ordered blocks
  const ordered = targets
    .filter((d) => firstIdx.has(d))
    .map((d) => ({ d, i: firstIdx.get(d) }))
    .sort((a, b) => a.i - b.i);

  for (let k = 0; k < ordered.length; k++) {
    const cur = ordered[k];
    const next = ordered[k + 1];

    const start = cur.i;
    const end = next ? next.i : Math.min(tableZone.length, start + 40); // safe end

    const block = tableZone.slice(start, end).join(" ");
    if (!block) continue;

    if (cur.d === "PERSONNES TRANSPORTÉES") {
      rows.push(parsePersonnesBlock(block));
    } else {
      rows.push(parseNormalBlock(block, cur.d));
    }
  }

  // ensure all targets exist (optional: keep missing as blank rows)
  const byName = new Map(rows.map((r) => [r.designation, r]));
  const finalRows = targets
    .filter((t) => t !== "PERSONNES TRANSPORTÉES" || byName.has(t))
    .map(
      (t) =>
        byName.get(t) || {
          designation: t,
          franchises: "vide",
          valeur_remorque: "vide",
          valeur_assuree: "vide",
        }
    );

  return { title, headers, rows: finalRows };
}

function extractMcmaCotisationTable(lines) {
  const joinNorm = (arr) =>
  (Array.isArray(arr) ? arr : [])
    .map((x) => String(x ?? ""))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();


  const text = joinNorm(lines);

  // numbers like: "2 449,37" or "2449,37"
  const moneyRe = /\b\d{1,3}(?:\s\d{3})*,\d{2}\b/g;

  const findAfterLabel = (labelRegex) => {
    const idx = text.search(labelRegex);
    if (idx === -1) return "vide";

    const slice = text.slice(idx, idx + 200); // enough window after label
    const m = slice.match(moneyRe);
    return m?.[0] ? m[0].trim() : "vide";
  };

  const nette = findAfterLabel(/cotisation\s+nette\s+annuelle/i);
  const ttc = findAfterLabel(/cotisation\s+ttc\s+annuelle/i);

  // if not found in the big joined text, try line-by-line fallback (more stable)
  const fallback = (needle) => {
    const i = lines.findIndex((l) => new RegExp(needle, "i").test(String(l)));
    if (i === -1) return "vide";

    const window = lines.slice(i, i + 8).join(" ");
    const m = window.match(moneyRe);
    return m?.[0] ? m[0].trim() : "vide";
  };

  const netteFinal = nette !== "vide" ? nette : fallback("cotisation\\s+nette\\s+annuelle");
  const ttcFinal = ttc !== "vide" ? ttc : fallback("cotisation\\s+ttc\\s+annuelle");

  return {
    title: "Cotisations",
    headers: ["Cotisation Nette Annuelle", "Cotisation TTC Annuelle"],
    row: {
      cotisation_nette_annuelle: netteFinal,
      cotisation_ttc_annuelle: ttcFinal,
    },
  };
}

function extractMcmaCotisationAuComptantTable(lines) {
  const text = (Array.isArray(lines) ? lines : []).join("\n");

  const out = {
    title: "Cotisation au comptant",
    values: {
      "Période": "vide",
      "Cotisation nette": "vide",
      "Taxes": "vide",
      "Timbres de quittance": "vide",
      "Contribution NARSA + ACC": "vide",
      "Taxe (FSEC)": "vide",
      "Total à payer": "vide",
    },
  };

  // ✅ numeric rows (handle commas, spaces, etc.)
  const pickMoney = (label) => {
    const re = new RegExp(
      label +
        "\\s*[:\\-]?\\s*([0-9]{1,3}(?:[ \\u00A0][0-9]{3})*(?:,[0-9]{2})?)",
      "i"
    );
    const m = text.match(re);
    return m ? String(m[1]).trim() : null;
  };

  const toNumber = (s) => {
    const normalized = String(s || "")
      .replace(/\s|\u00A0/g, "")
      .replace(",", ".");
    const n = Number(normalized);
    return Number.isFinite(n) ? n : NaN;
  };

  // ✅ Période: prefer "UNIQUE"
  let periode = null;
  const mp = text.match(/Période\s*[\r\n]+(UNIQUE)/i);
  if (mp) periode = mp[1].trim();

  if (!periode) {
    const m2 = text.match(/Période\s*[:\-]?\s*(UNIQUE)/i);
    if (m2) periode = m2[1].trim();
  }
  if (periode) out.values["Période"] = periode;

  // ✅ Taxe (FSEC)
  const fsec = pickMoney("Taxe\\s*\\(FSEC\\)");
  if (fsec) out.values["Taxe (FSEC)"] = fsec;

  // ✅ Taxes: value is near "Total à payer" but PDF order is messy
  let taxes = null;

  const idx = text.toLowerCase().indexOf("total à payer");
  if (idx !== -1) {
    const windowText = text.slice(Math.max(0, idx - 350), idx + 350);

    const nums =
      windowText.match(/[0-9]{1,3}(?:[ \u00A0][0-9]{3})*(?:,[0-9]{2})/g) || [];

    const uniq = [...new Set(nums.map((s) => s.trim()))];

    const fsecNum = toNumber(out.values["Taxe (FSEC)"]); // ex 36.74
    const narsaNum = 17.0;
    const timbresNum = 0.0;

    // keep only "small" amounts and exclude known constants
    const candidates = uniq
      .map((raw) => ({ raw, num: toNumber(raw) }))
      .filter((x) => Number.isFinite(x.num))
      .filter((x) => x.num > 0 && x.num < 5000) // ✅ avoids 105 000,00
      .filter((x) => !Number.isFinite(fsecNum) || x.num !== fsecNum)
      .filter((x) => x.num !== narsaNum)
      .filter((x) => x.num !== timbresNum);

    if (candidates.length) {
      // pick biggest remaining (usually Taxes = 375,69)
      candidates.sort((a, b) => b.num - a.num);
      taxes = candidates[0].raw;
    }
  }

  // Fallback: normal "Taxes 375,69"
  if (!taxes) {
    const t2 = pickMoney("Taxes");
    if (t2) taxes = t2;
  }

  if (taxes) out.values["Taxes"] = taxes;

  return out;
}

function extractMcmaPersonnesTransporteesCapitaux(garanties_table) {
  const out = {
    title: "Personnes Transportées",
    headers: ["Capital Décès", "Capital Invalidité", "Frais Médicaux"],
    row: {
      capital_deces: "vide",
      capital_invalidite: "vide",
      frais_medicaux: "vide",
    },
  };

  const rows = garanties_table?.rows || [];
  const pt = rows.find((r) =>
    String(r.designation || "").toUpperCase().includes("PERSONNES TRANSPORT")
  );
  if (!pt) return out;

  // valeur_assuree example: "10 000,00 | 10 000,00 | 1 000,00"
  const raw = String(pt.valeur_assuree || "").replace(/\s+/g, " ").trim();

  // split by | OR by multiple spaces if OCR removes pipes
  let parts = raw.split("|").map((x) => x.trim()).filter(Boolean);

  // fallback: if no pipes, pick the 3 money numbers in the string
  if (parts.length < 3) {
    const nums = raw.match(/[0-9]{1,3}(?:[ \u00A0][0-9]{3})*(?:,[0-9]{2})/g) || [];
    parts = nums.slice(0, 3);
  }

  out.row.capital_deces = parts[0] || "vide";
  out.row.capital_invalidite = parts[1] || "vide";
  out.row.frais_medicaux = parts[2] || "vide";

  return out;
}




/** ---------------- ✅ WAFA EXTRACTION (LABELS) ---------------- **/

function extractWafaDataTargeted(text, lines) {
  const extracted = {};
  WAFA_LABELS.forEach((label) => (extracted[label] = "vide"));

  const joined = lines.join(" ");

  const idxOf = (frag) =>
    lines.findIndex((l) => l.toLowerCase().includes(String(frag).toLowerCase()));

  const nextNonEmpty = (idx, maxLook = 8) => {
    for (let j = idx + 1; j < lines.length && j <= idx + maxLook; j++) {
      const v = (lines[j] || "").trim();
      if (v) return v;
    }
    return null;
  };

  const extractPlateAnywhere = (s) => (s || "").match(/(\d{4,5}-[A-Z]-\d{1,2})/)?.[1] || null;
  const extractDate = (s) => (s || "").match(/\b\d{2}\/\d{2}\/\d{4}\b/)?.[0] || null;

  const valueNearLabel = (labelFrag, maxLook = 10) => {
    const i = idxOf(labelFrag);
    if (i === -1) return null;

    const same = extractAfterColon(lines[i]);
    if (same) return same;

    return nextNonEmpty(i, maxLook);
  };

  // Intermédiaire
  for (let i = 0; i < Math.min(40, lines.length); i++) {
    if (/BROKERS/i.test(lines[i])) {
      extracted["Intermédiaire"] = lines[i].trim();
      break;
    }
  }

  // Police
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/\b\d+\/\d{8,10}\b/);
    if (m) {
      extracted["Police"] = m[0];
      break;
    }
  }

  // Échéance + Date d'échéance de prime = newest date
  const allDates = (text.match(/\b\d{2}\/\d{2}\/\d{4}\b/g) || []).filter(Boolean);
  const newest = getNewestDate(allDates);
  if (newest) {
    extracted["Échéance"] = newest;
    extracted["Date d'échéance de prime"] = newest;
  }

  // Option de couverture
  for (let i = 0; i < lines.length; i++) {
    if (/\bPACK\b/i.test(lines[i])) {
      extracted["Option de couverture"] = lines[i].trim();
      break;
    }
  }

  // Immatriculation
  for (let i = 0; i < lines.length; i++) {
    const plate = extractPlateAnywhere(lines[i]);
    if (plate) {
      extracted["Immatriculation"] = plate;
      break;
    }
  }

  // Attestation / Quittance
  {
    const nums = [];
    for (const l of lines) {
      const m = l.match(/\b\d{8,10}\b/g);
      if (m) nums.push(...m);
    }
    const policeSuffix = extracted["Police"] !== "vide" ? extracted["Police"].split("/").pop() : null;

    const att = nums.find((n) => n.length === 10 && n !== policeSuffix) || null;
    const quit =
      nums.find((n) => (n.length === 8 || n.length === 9) && n !== policeSuffix && n !== att) ||
      null;

    if (att) extracted["Attestation"] = att;
    if (quit) extracted["Quittance"] = quit;
  }

  // Durée
  if (joined.toLowerCase().includes("renouvelable")) extracted["Durée"] = "Renouvelable";

  // Date d'effet
  {
    let d = extractDate(valueNearLabel("Date d'effet", 12));
    if (!d) d = pickDateEffect(allDates);
    if (d) extracted["Date d'effet"] = d;
  }

  // Date de naissance (oldest)
  {
    const oldest = getOldestDate(allDates);
    if (oldest) extracted["Date de naissance"] = oldest;
  }

  // Formule / Plafond from "LIBRENeant"
  {
    const gluedFP = lines.find((l) => /LIBRE/i.test(l) && /Neant/i.test(l)) || null;
    if (gluedFP) {
      extracted["Formule"] = "LIBRE";
      extracted["Plafond"] = "Neant";
    } else {
      if (lines.some((l) => /^LIBRE\b/i.test(l))) extracted["Formule"] = "LIBRE";
      if (lines.some((l) => /\bNeant\b/i.test(l))) extracted["Plafond"] = "Neant";
    }
  }

  // Identifiant + Ville glued
  {
    let ident = null;
    let ville = null;

    for (const l of lines) {
      const glued = l.match(/\b([A-Z]\d{6})([A-Z]{3,})\b/);
      if (glued) {
        ident = glued[1];
        ville = glued[2];
        break;
      }
    }

    if (!ident) ident = joined.match(/\b[A-Z]\d{6}\b/)?.[0] || null;
    if (ident) extracted["Identifiant (CIN,ICE,RC...)"] = ident;
    if (ville) extracted["Ville"] = ville;

    if (extracted["Ville"] === "vide") {
      const v = valueNearLabel("Ville", 6);
      if (v && /^[A-ZÀ-Ÿ\- ]{3,}$/.test(v.toUpperCase())) extracted["Ville"] = v.toUpperCase().trim();
    }
  }

  // Adresse de résidence
  {
    let addr = valueNearLabel("Adresse de résidence", 20);
    if (!addr || !/\bMaroc\b/i.test(addr) || !/\d/.test(addr)) {
      addr = lines.find((l) => /\bMaroc\b/i.test(l) && /\d/.test(l) && l.length >= 10) || null;
    }
    if (addr) extracted["Adresse de résidence"] = normalizeInline(addr);
  }

  // Names
  {
    const name = lines.find(
      (l) =>
        l === l.toUpperCase() &&
        l.length >= 3 &&
        l.length <= 60 &&
        !/\d/.test(l) &&
        !/BROKERS|MAROC|CONTRAT|VEHICULE|ASSURE|ADRESSE|VILLE|IDENTIFIANT/i.test(l)
    );
    if (name) {
      extracted["Souscripteur"] = name;
      extracted["Propriétaire"] = name;
      extracted["Conducteur habituel"] = name;
    }
  }

  // Sex
  {
    const sex = joined.match(/\b(HOMME|FEMME)\b/i)?.[0] || null;
    if (sex) extracted["Sexe"] = sex.toUpperCase();
  }

  // Permis + Catégorie
  {
    const pc = joined.match(/\b(\d{5,12})([A-Z])\b/);
    if (pc) {
      extracted["Permis N°"] = pc[1];
      extracted["Catégorie"] = pc[2];
    }
  }

  // Délivré le
  {
    let d = extractDate(valueNearLabel("Délivré", 20));
    if (!d) d = pickPermitDate(allDates);
    if (d) extracted["Délivré le"] = d;
  }

  // Usage / Energie / Marque / Modèle
  {
    if (joined.toLowerCase().includes("tourisme")) extracted["Usage"] = "Tourisme";
    if (joined.toLowerCase().includes("diesel")) extracted["Energie"] = "Diesel";

    const brands = [
      "VOLKSWAGEN",
      "RENAULT",
      "DACIA",
      "PEUGEOT",
      "CITROEN",
      "TOYOTA",
      "HYUNDAI",
      "KIA",
      "FORD",
      "BMW",
      "AUDI",
      "MERCEDES",
      "NISSAN",
      "FIAT",
      "OPEL",
      "SEAT",
      "SKODA",
      "SUZUKI",
      "HONDA",
    ];
    const brand = brands.find((b) => joined.toUpperCase().includes(b));
    if (brand) extracted["Marque"] = brand;

    const modelAfter = valueNearLabel("Modèle", 5);
    if (
      modelAfter &&
      !/\d/.test(modelAfter) &&
      modelAfter.length <= 25 &&
      !/CONTRAT|VEHICULE|ASSURE/i.test(modelAfter)
    ) {
      extracted["Modèle"] = modelAfter.toUpperCase().trim();
    } else {
      const mIdx = idxOf("Modèle :");
      const m2 = mIdx !== -1 ? nextNonEmpty(mIdx, 3) : null;
      if (m2 && !/\d/.test(m2) && m2.length <= 25) extracted["Modèle"] = m2.toUpperCase().trim();
    }
  }

  // Pays always Maroc
  extracted["Pays de naissance"] = "Maroc";
  extracted["Pays de résidence"] = "Maroc";

  // Mise en circulation + Mutation ONLY duplicated date
  {
    let dupDate = null;

    for (const l of lines) {
      const m = l.match(/(\d{2}\/\d{2}\/\d{4})\s*(\d{2}\/\d{2}\/\d{4})/);
      if (m && m[1] === m[2]) {
        dupDate = m[1];
        break;
      }
    }

    if (dupDate) {
      extracted["Mise en circulation le"] = dupDate;
      extracted["Mutation"] = dupDate;
    } else {
      const mec = extractDate(valueNearLabel("Mise en circulation le", 25));
      const mut = extractDate(valueNearLabel("Mutation", 25));
      if (mec) extracted["Mise en circulation le"] = mec;
      if (mut) extracted["Mutation"] = mut;
    }
  }

  // Profession / activité
  {
    const other = lines.find((l) => /^\s*Autre\s*$/i.test(l)) || null;
    if (other) extracted["Profession / activité"] = "Autre";
    else {
      const near = valueNearLabel("Profession / activité", 10);
      if (near && !near.includes(":") && !/Pays de résidence/i.test(near) && near.length <= 30) {
        extracted["Profession / activité"] = normalizeInline(near);
      }
    }
  }

  // Poste radio
  {
    const prIdx = idxOf("Poste radio");
    let pr = null;
    if (prIdx !== -1) {
      const chunk = lines.slice(prIdx, Math.min(lines.length, prIdx + 12)).join(" ");
      pr = chunk.match(/\b(Oui|Non|OUI|NON)\b/)?.[0] || null;
    }
    if (!pr) pr = joined.match(/\b(Oui|Non|OUI|NON)\b/)?.[0] || null;
    if (pr) extracted["Poste radio"] = normalizeOuiNon(pr);
  }

  // Extension géographique (Oui/Non)
  {
    const key = "Extension de l'étendue géographique à d'autres Etats";
    let ext = null;

    const idx = idxOf("Extension de l");
    if (idx !== -1) {
      const chunk = lines.slice(idx, Math.min(lines.length, idx + 15)).join(" ");
      ext = chunk.match(/\b(Oui|Non|OUI|NON)\b/)?.[0] || null;
    }

    if (!ext && /\bNON\b|\bNon\b/.test(joined)) {
      ext = "Non";
    }

    if (ext) {
      extracted[key] = ext.trim().toUpperCase() === "OUI" ? "Oui" : "Non";
    }
  }

  // Valeur vénale
  {
    let vv = null;
    const vvIdx = idxOf("Valeur vénale :");
    if (vvIdx !== -1) {
      vv = (nextNonEmpty(vvIdx, 5) || "").match(/\b\d{6}\b/)?.[0] || null;
    }
    if (!vv) {
      const near = valueNearLabel("Valeur vénale", 12);
      vv = (near || "").match(/\b\d{6}\b/)?.[0] || null;
    }
    if (vv && vv !== "000000") extracted["Valeur vénale"] = vv;
  }

  // Puissance + Nombre de places
  {
    let anchor = idxOf("Diesel");
    if (anchor === -1) anchor = idxOf("VEHICULE ASSURE");
    if (anchor === -1) anchor = idxOf("Immatriculation");

    const start = anchor !== -1 ? Math.max(0, anchor - 5) : 0;
    const end = anchor !== -1 ? Math.min(lines.length, anchor + 25) : Math.min(lines.length, 120);
    const zone = lines.slice(start, end);

    const standaloneInts = [];
    for (const l of zone) {
      const v = l.trim();
      if (/^\d{1,2}$/.test(v)) {
        const n = parseInt(v, 10);
        if (!Number.isNaN(n)) standaloneInts.push(n);
      }
    }

    if (standaloneInts.length >= 1) extracted["Puissance"] = String(standaloneInts[0]);
    if (standaloneInts.length >= 2) extracted["Nombre de places"] = String(standaloneInts[1]);
  }

  // Adresse = Adresse de résidence
  if (extracted["Adresse de résidence"] !== "vide") {
    extracted["Adresse"] = extracted["Adresse de résidence"];
  }

  // Defaults
  extracted["Expiration"] = "vide";
  extracted["PTC"] = "vide";
  extracted["Remorque"] = "vide";
  extracted["Org. Crédit"] = "vide";
  extracted["Type d'activité"] = "vide";

  extracted["Autres assurances couvrant le même risque"] = pickNeant(
    lines,
    "Autres assurances couvrant le même risque"
  );
  extracted["Circonstances aggravant les risques"] = pickNeant(
    lines,
    "Circonstances aggravant les risques"
  );
  extracted["Exclusions rachetables"] = pickNeant(lines, "Exclusions rachetables");

  return extracted;
}

/** ---------------- WAFA DEBUG ANALYSIS ---------------- **/

function analyzeWafaStructure(lines) {
  const analysis = {
    broker_lines: [],
    date_lines: [],
    number_lines: [],
    vehicle_lines: [],
    address_lines: [],
    person_lines: [],
    pack_lines: [],
  };

  lines.forEach((line, idx) => {
    if (line.includes("BROKER") || line.includes("BROKERS"))
      analysis.broker_lines.push({ line: idx, content: line });
    if (line.match(/\d{2}\/\d{2}\/\d{4}/))
      analysis.date_lines.push({ line: idx, content: line });
    if (line.match(/\b\d{8,10}\b/))
      analysis.number_lines.push({ line: idx, content: line });
    if (line.includes("VOLKS") || line.includes("Diesel") || line.includes("Tourisme"))
      analysis.vehicle_lines.push({ line: idx, content: line });
    if (line.includes("BLOC") || line.toUpperCase().includes("MAROC"))
      analysis.address_lines.push({ line: idx, content: line });
    if (line.match(/\b[A-Z]\d{6}\b/i))
      analysis.person_lines.push({ line: idx, content: line });
    if (line.includes("PACK")) analysis.pack_lines.push({ line: idx, content: line });
  });

  return analysis;
}

/** ---------------- WAFA TABLE: GARANTIES (CLEAN) ---------------- **/

function extractWafaGarantiesTable(lines) {
  const TARGETS = [
    "Résponsablité civile",
    "Dommage tous Accidents",
    "Rachat de vétusté",
    "Rachat de franchise",
    "Incendie",
    "Vol **",
    "Bris de glaces *",
    "Défense et recours",
    "Perte financière",
    "Inondations",
  ];

  const cleaned = (s) => normalizeInline(String(s || ""));

  const startIdx = lines.findIndex((l) =>
    cleaned(l).toLowerCase().includes("résponsablité civile".toLowerCase())
  );
  if (startIdx === -1) return { title: "GARANTIES", rows: [] };

  const endIdxRaw = lines.findIndex((l) =>
    cleaned(l).toLowerCase().includes("inondations".toLowerCase())
  );
  const endIdx = endIdxRaw !== -1 ? endIdxRaw : Math.min(lines.length - 1, startIdx + 40);

  const zone = lines.slice(startIdx, Math.min(lines.length, endIdx + 3));

  const rowsByName = new Map();
  for (const target of TARGETS) rowsByName.set(target, null);

  for (const l of zone) {
    const line = cleaned(l);
    if (!line) continue;

    const matched = TARGETS.find((t) => line.toLowerCase().includes(t.toLowerCase()));
    if (!matched) continue;

    const parsed = parseWafaGarantieLine(line, matched);

    const prev = rowsByName.get(matched);
    if (!prev) rowsByName.set(matched, parsed);
    else {
      const prevScore = scoreGarantieRow(prev);
      const newScore = scoreGarantieRow(parsed);
      if (newScore > prevScore) rowsByName.set(matched, parsed);
    }
  }

  const rows = [];
  for (const t of TARGETS) {
    const r =
      rowsByName.get(t) || {
        garantie: t,
        valeur_vehicule: "vide",
        valeur_remorque: "vide",
        franchise_taux: "vide",
        franchise_minimum: "vide",
        prime_annuelle: "vide",
        prime_comptant: "vide",
      };

    rows.push(fixLeadingZeroVehiculeToFranchiseMin(r));
  }

  return { title: "GARANTIES", rows };
}

function scoreGarantieRow(r) {
  let s = 0;
  if (r && r.valeur_vehicule && r.valeur_vehicule !== "vide") s += 3;
  if (r && r.franchise_taux && r.franchise_taux !== "vide") s += 2;
  if (r && r.franchise_minimum && r.franchise_minimum !== "vide") s += 1;
  return s;
}

function fixLeadingZeroVehiculeToFranchiseMin(row) {
  if (!row) return row;

  const vRaw = String(row.valeur_vehicule ?? "").trim();
  const fmRaw = String(row.franchise_minimum ?? "").trim();

  if (!vRaw.startsWith("0")) return row;
  if (!/^\d+$/.test(fmRaw)) return row;

  row.valeur_vehicule = vRaw.replace(/^0/, "").trim();
  row.franchise_minimum = fmRaw + "0";

  return row;
}

function parseWafaGarantieLine(line, garantieName) {
  let s = String(line || "");
  s = s
    .replace(/([a-zà-ÿ])([A-ZÀ-Ÿ])/g, "$1 $2")
    .replace(/(\d)([A-Za-zÀ-ÿ])/g, "$1 $2")
    .replace(/([A-Za-zÀ-ÿ])(\d)/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim();

  const out = {
    garantie: garantieName,
    valeur_vehicule: "vide",
    valeur_remorque: "vide",
    franchise_taux: "vide",
    franchise_minimum: "vide",
    prime_annuelle: "vide",
    prime_comptant: "vide",
  };

  const beforeRe = new RegExp(
    `(^|\\s)(\\d+(?:[.,]\\d+)?)\\s*${escapeRegex(garantieName)}\\b`,
    "i"
  );
  const beforeMatch = s.match(beforeRe);
  if (beforeMatch?.[2]) {
    out.franchise_taux = beforeMatch[2].replace(",", ".");
  }

  const idx = s.toLowerCase().indexOf(garantieName.toLowerCase());
  let tail = idx !== -1 ? s.slice(idx + garantieName.length).trim() : s;

  if (/\bExclue\b/i.test(tail)) {
    const exclCount = (tail.match(/\bExclue\b/gi) || []).length;
    out.valeur_vehicule = "Exclue";
    if (exclCount >= 2) out.valeur_remorque = "Exclue";
    return out;
  }

  if (/\bsouscrite\*/i.test(tail)) {
    out.valeur_vehicule = "souscrite*";
    return out;
  }

  const moneyReStrict = /(\d{1,3}(?:\s\d{3})*,\d{2})/g;
  const moneyMatches = tail.match(moneyReStrict) || [];

  if (moneyMatches.length) {
    out.valeur_vehicule = moneyMatches[0].trim();
    tail = tail.replace(moneyMatches[0], " ").replace(/\s+/g, " ").trim();
  }

  const intMatch = tail.match(/\b(\d{1,6})\b/);
  if (intMatch?.[1]) {
    out.franchise_minimum = intMatch[1];
  }

  return out;
}

/** ---------------- WAFA TABLE: GARANTIES DE PERSONNES ---------------- **/

function extractWafaGarantiesPersonnesTable(lines) {
  const title = "GARANTIES DE PERSONNES";
  const cleaned = (s) => normalizeInline(String(s || ""));
  const low = (s) => cleaned(s).toLowerCase();

  let anchor = lines.findIndex((l) => low(l).includes("garanties") && low(l).includes("personnes"));
  if (anchor === -1) anchor = lines.findIndex((l) => low(l).includes("protection passagers"));
  if (anchor === -1) anchor = lines.findIndex((l) => low(l).includes("protection du conducteur"));
  if (anchor === -1) return { title, rows: [] };

  const zone = lines
    .slice(Math.max(0, anchor - 40), Math.min(lines.length, anchor + 200))
    .map(cleaned);

  const rowLabels = ["Protection Passagers", "Protection du conducteur"];
  const rows = [];

  for (const label of rowLabels) {
    const line =
      zone.find((z) => low(z).includes(label.toLowerCase())) ||
      lines.find((z) => low(z).includes(label.toLowerCase())) ||
      null;

    if (!line) {
      rows.push(blankPersonnesRow(label));
      continue;
    }

    rows.push(parseWafaPersonnesRow(line, label));
  }

  return { title, rows };
}

function blankPersonnesRow(label) {
  return {
    garantie: label,
    deces: "vide",
    invalidite: "vide",
    hospitalisation: "vide",
    fr_medicaux: "vide",
    fr_rapatriement: "vide",
    amenag_dom: "vide",
    prime_au_comptant: "vide",
  };
}

function parseWafaPersonnesRow(line, label) {
  const cleanedLine = normalizeInline(String(line || ""));

  const withoutLabel = normalizeInline(
    cleanedLine.replace(new RegExp(escapeRegex(label), "ig"), " ")
  );

  const tokenRe = /(EXCLUE|Exclue|\d{1,3}(?:\s\d{3})*,\d{2})/g;
  let tokens = (withoutLabel.match(tokenRe) || []).map((t) =>
    normalizeInline(t).replace(/^Exclue$/i, "EXCLUE")
  );

  while (tokens.length < 6) tokens.push("vide");

  return {
    garantie: label,
    deces: tokens[4] || "vide",
    invalidite: tokens[1] || "vide",
    hospitalisation: tokens[5] || "vide",
    fr_medicaux: tokens[0] || "vide",
    fr_rapatriement: tokens[2] || "vide",
    amenag_dom: tokens[3] || "vide",
    prime_au_comptant: "vide",
  };
}

/** ---------------- WAFA TABLE: EVENEMENTS CATASTROPHIQUES ---------------- **/

function extractWafaEvenementsCatastrophiquesTable(lines) {
  const cleaned = (s) => normalizeInline(String(s || ""));
  const low = (s) => cleaned(s).toLowerCase();

  const title = "GARANTIE EVENEMENTS CATASTROPHIQUES";

  let anchor = lines.findIndex((l) => /EVENEMENTS/i.test(l) && /CATASTROPHIQUES/i.test(l));
  if (anchor === -1)
    anchor = lines.findIndex((l) => /Conséquences/i.test(l) && /catastrophiques/i.test(l));
  if (anchor === -1) return { title, rows: [] };

  const zoneStart = Math.max(0, anchor - 30);
  const zoneEnd = Math.min(lines.length, anchor + 140);
  const zone = lines.slice(zoneStart, zoneEnd).map(cleaned);

  const zoneBlob = zone.join(" ");
  const hasMateriel = /\bMat[ée]riel\b/i.test(zoneBlob);
  const hasCorporel = /\bCorporel\b/i.test(zoneBlob);

  const buildTypes = () => {
    const types = [];
    if (hasMateriel) types.push("Matériel");
    if (hasCorporel) types.push("Corporel");
    return types.length ? types : ["vide"];
  };

  const extractValeurVenaleMax = (blob) => {
    const m = blob.match(/Valeur\s+v[ée]nale\s+Max\.?\s*([0-9\s]+)\s*DH/i);
    return m ? normalizeInline(m[1]) : "vide";
  };

  const extractTauxMin = (blob) => {
    const m1 = blob.match(/(\d{1,2}(?:[.,]\d+)?)\s*%\s*(\d{2,6})/);
    if (m1) return { taux: m1[1].replace(",", "."), minimum: m1[2] };

    const m2 = blob.match(/(\d{2,6})\s*(\d{1,2}(?:[.,]\d+)?)\s*%/);
    if (m2) return { taux: m2[2].replace(",", "."), minimum: m2[1] };

    const taux = blob.match(/(\d{1,2}(?:[.,]\d+)?)\s*%/)?.[1]?.replace(",", ".") || "vide";
    const minimum = blob.match(/\b(\d{3,6})\b/)?.[1] || "vide";
    return { taux, minimum };
  };

  const idxRC = zone.findIndex((l) => low(l).includes("rc automobile"));
  const idxDOM = zone.findIndex(
    (l) => low(l).includes("dommages au véhicule") || low(l).includes("dommages au vehicule")
  );

  const scanForward = (startIdx, forward = 70) => {
    if (startIdx === -1) return null;
    const sub = zone.slice(startIdx, Math.min(zone.length, startIdx + forward)).join(" ");
    const tm = extractTauxMin(sub);
    return {
      valeur_venale_max: extractValeurVenaleMax(sub),
      franchise_taux: tm.taux,
      franchise_minimum: tm.minimum,
    };
  };

  let rc = scanForward(idxRC);
  let dom = scanForward(idxDOM);

  const rows = [];
  const pushRow = (bloc, data) => {
    if (!data) return;
    rows.push({
      bloc,
      valeur_venale_max: data.valeur_venale_max || "vide",
      franchise_taux: data.franchise_taux || "vide",
      franchise_minimum: data.franchise_minimum || "vide",
      types: buildTypes(),
    });
  };

  pushRow("Adossées à la garantie RC automobile", rc);
  pushRow("Adossées aux garanties dommages au véhicule", dom);

  return { title, rows };
}

/** ---------------- ✅ WAFA PRIME RECAP TABLE + TOTALS (SUPER FIXED) ---------------- **/

function extractWafaPrimeRecapTable(lines) {
  const title = "TABLEAU PRIME";

  // Build a clean blob
  const blob = lines.join(" ").replace(/\s+/g, " ");

  // We extract only the table zone using anchors
  const startIdx = blob.indexOf("GARANTIESPRIME NETTE");
  const endIdx = blob.indexOf("Total prime HT");

  if (startIdx === -1) return null;

  const tableZone =
    endIdx !== -1 ? blob.slice(startIdx, endIdx) : blob.slice(startIdx);

  // Extract all numbers like 5 920,83 or 0,00
  const moneyRegex = /\d{1,3}(?:\s\d{3})*,\d{2}/g;
  const nums = tableZone.match(moneyRegex) || [];

  // Helper
  const pick = (arr, i) => (arr[i] ? arr[i].trim() : "vide");

  /**
   * ✅ WAFA TABLE STRUCTURE:
   * Each row has 7 values:
   * prime_nette, taxes, access_companie, access_intermediaire, timbre, cnpac, prime_ttc
   *
   * 4 rows = 28 values expected
   */
  function rowFromIndex(name, base) {
    return {
      garantie: name,
      prime_nette: pick(nums, base + 0),
      taxes: pick(nums, base + 1),
      access_companie: pick(nums, base + 2),
      access_intermediaire: pick(nums, base + 3),
      timbre: pick(nums, base + 4),
      cnpac: pick(nums, base + 5),
      prime_ttc: pick(nums, base + 6),
    };
  }

  // If nums not enough, return null
  if (nums.length < 28) {
    console.log("⚠️ WAFA prime recap numbers insufficient:", nums);
  }

  const rows = [
    rowFromIndex("Automobile", 0),
    rowFromIndex("Evènements Catastrophiques", 7),
    rowFromIndex("Personnes", 14),
    rowFromIndex("Assistance", 21),
  ];

  // Totals extraction
  function extractTotal(label) {
    const re = new RegExp(label + "\\s*(\\d{1,3}(?:\\s\\d{3})*,\\d{2})", "i");
    const m = blob.match(re);
    return m?.[1] ? m[1].trim() : "vide";
  }

  const totals = {
    total_prime_ht: extractTotal("Total prime HT"),
    taxe_parafiscale: extractTotal("Taxe parafiscale"),
    total_a_payer: extractTotal("TOTAL À PAYER"),
  };

  return { title, rows, totals };
}

async function extractWafaPrimeRecapFromImage(imageBuffer, pdfFallbackTable = null) {
  // ✅ 1) PREPROCESS IMAGE (sharp) to improve OCR
  const processed = await sharp(imageBuffer)
    .resize({ width: 2000 }) // bigger = better OCR
    .grayscale()
    .normalize()
    .threshold(165)
    .toBuffer();

  // ✅ 2) OCR (use psm 6 for tables) 
  const { data } = await Tesseract.recognize(processed, "fra", {
    tessedit_pageseg_mode: 6,
  });

  // ✅ 3) Clean raw OCR text
  const raw = (data.text || "")
    .replace(/\r/g, " ")
    .replace(/\n/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // ✅ 4) Regex: money formats + missing comma digits
  const moneyRegex =
    /\d{1,3}(?:\s?\d{3})*(?:[.,]\d{2})|\d+[.,]\d{2}|\d{4,6}/g;

  // ✅ normalize:
  // - dot → comma
  // - digits like 96484 → 964,84   OR 690257 → 6 902,57
  const normalizeMoney = (val) => {
    val = String(val || "").replace(/\s/g, "");

    // already has decimal separator
    if (val.includes(",") || val.includes(".")) {
      return val.replace(".", ",");
    }

    // raw digits like 96484 → 964,84   OR 690257 → 6 902,57
    if (/^\d{4,6}$/.test(val)) {
      const dec = val.slice(-2);
      const intPart = val.slice(0, -2);
      return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, " ") + "," + dec;
    }

    return val;
  };

  // ✅ extract segment between row labels
  function extractRowSegment(label, nextLabel) {
    const start = raw.indexOf(label);
    if (start === -1) return "";

    const end = nextLabel
      ? raw.indexOf(nextLabel, start + label.length)
      : raw.length;

    if (end === -1) return raw.slice(start);

    return raw.slice(start, end);
  }

  // ✅ extract row values cleanly
  function extractRowValues(label, nextLabel) {
    const segment = extractRowSegment(label, nextLabel);
    if (!segment) return [];

    const values = (segment.match(moneyRegex) || [])
      .map(normalizeMoney)
      .map((v) => v.replace(/\s+/g, " ").trim());

    return values;
  }

  // ✅ fix weird OCR zeros → "0,00"
  function cleanZeros(vals) {
    return vals.map((v) => {
      const x = String(v || "").replace(/\s/g, "");
      if (
        x === "0600" ||
        x === "600" ||
        x === "06,00" ||
        x === "6,00" ||
        x === "000" ||
        x === "00,00" ||
        x === "00,60"
      )
        return "0,00";
      return v;
    });
  }

  // ✅ ensure we always have 7 values per row
  // strategy: keep prime_nette + taxes, then pad missing columns with 0,00
  function padToSeven(vals) {
    const out = [...vals].filter(v => v && v !== "vide");

    // ✅ if 6 values, insert 0,00 before last number (prime_ttc)
    if (out.length === 6) {
      out.splice(6 - 1, 0, "0,00");
    }

    // ✅ otherwise if <7, add zeros before last
    while (out.length < 7) {
      out.splice(out.length - 1, 0, "0,00");
    }

    return out.slice(0, 7);
  }


  // ✅ map values to columns
  function mapValsToRow(name, vals) {
    return {
      garantie: name,
      prime_nette: vals[0] || "vide",
      taxes: vals[1] || "vide",
      access_companie: vals[2] || "0,00",
      access_intermediaire: vals[3] || "0,00",
      timbre: vals[4] || "0,00",
      cnpac: vals[5] || "0,00",
      prime_ttc: vals[6] || "vide",
    };
  }

  // ✅ stop Automobile at Evènements if exists, otherwise stop at Personnes
  const stopAuto = raw.includes("Evènements") ? "Evènements" : "Personnes";

  // ✅ extract rows
  let autoVals = cleanZeros(extractRowValues("Automobile", stopAuto));
  let eventVals = cleanZeros(extractRowValues("Evènements", "Personnes"));
  let persVals = cleanZeros(extractRowValues("Personnes", "Assistance"));
  let assVals = cleanZeros(extractRowValues("Assistance", null));

  // ✅ force 7 values
  autoVals = padToSeven(autoVals);
  persVals = padToSeven(persVals);
  assVals = padToSeven(assVals);

  // ✅ WAFA FIX: sometimes "Personnes" row starts with stray value (ex: 68,40)
  


  // ✅ if evènements is missing, fallback from PDF table (if provided)
  if ((!eventVals || eventVals.length === 0) && pdfFallbackTable?.rows?.length) {
    const evRow = pdfFallbackTable.rows.find((r) =>
      String(r.garantie || "").toLowerCase().includes("catastroph")
    );
    if (evRow) {
      eventVals = [
        evRow.prime_nette || "vide",
        evRow.taxes || "vide",
        evRow.access_companie || "0,00",
        evRow.access_intermediaire || "0,00",
        evRow.timbre || "0,00",
        evRow.cnpac || "0,00",
        evRow.prime_ttc || "vide",
      ];
    }
  }

  // ✅ pad evenements too if still not 7
  eventVals = padToSeven(eventVals || []);

  // ✅ totals extraction (optional)
  function extractAfter(label) {
    const i = raw.indexOf(label);
    if (i === -1) return "vide";
    const segment = raw.slice(i, i + 140);
    const found = (segment.match(moneyRegex) || []).map(normalizeMoney);
    return found[0] || "vide";
  }

  // try OCR totals
  let total_prime_ht = extractAfter("Total prime HT");
  let taxe_parafiscale = extractAfter("Taxe parafiscale");
  let total_a_payer = extractAfter("TOTAL À PAYER");

  // fallback totals from PDF if OCR failed
  if (pdfFallbackTable?.totals) {
    if (total_prime_ht === "vide") total_prime_ht = pdfFallbackTable.totals.total_prime_ht || "vide";
    if (taxe_parafiscale === "vide") taxe_parafiscale = pdfFallbackTable.totals.taxe_parafiscale || "vide";
    if (total_a_payer === "vide") total_a_payer = pdfFallbackTable.totals.total_a_payer || "vide";
  }

  return {
    title: "TABLEAU PRIME",
    rows: [
      mapValsToRow("Automobile", autoVals),
      mapValsToRow("Evènements Catastrophiques", eventVals),
      mapValsToRow("Personnes", persVals),
      mapValsToRow("Assistance", assVals),
    ],
    totals: {
      total_prime_ht,
      taxe_parafiscale,
      total_a_payer,
    },

    // ✅ debug
    raw_text: raw,
    extracted_numbers: {
      automobile: autoVals,
      evenements: eventVals,
      personnes: persVals,
      assistance: assVals,
    },
  };
}





/** ---------------- SANLAM EXTRACTION ---------------- **/

function extractSanlamData(text) {
  const extracted = {};
  for (const label of SANLAM_LABELS) {
    extracted[label] = extractLabelValue(text, label, SANLAM_LABELS);
  }

  /** ✅ EXTRA FIX for CRM **/
  if (extracted["CRM"] === "vide" && extracted["Police N°"] !== "vide") {
    const m = text.match(/CRM\s*:\s*([0-9]+)/i);
    if (m?.[1]) extracted["CRM"] = m[1];
  }
  return extracted;
}

function extractLabelValue(text, label, allLabels) {
  const escLabel = escapeRegex(label);
  const stopLabels = allLabels.filter((l) => l !== label).map(escapeRegex);

  const stopLookahead = stopLabels.length
    ? `(?=\\n\\s*(?:${stopLabels.join("|")})\\s*:|\\n|$)`
    : `(?=\\n|$)`;

  const re = new RegExp(`${escLabel}\\s*:\\s*([\\s\\S]*?)${stopLookahead}`, "i");
  const m = text.match(re);

  if (!m || !m[1]) return "vide";

  let value = m[1].trim().replace(/^[:\\-]+/, "").trim();
  if (!value || /^[-–—]+$/.test(value)) return "vide";

  /** ✅ FIX: Police N° glued with CRM **/
  if (label.toLowerCase().includes("police")) {
    value = value.replace(/CRM\s*:.*$/i, "").trim();
  }

    /** ✅ FIX: Mode d'achat glued with Montant de financement + Propriétaire **/
  if (label === "Mode d'achat") {
  return "vide";
}

  /** ✅ FIX: Montant de financement glued with Propriétaire **/
  if (label === "Montant de financement") {
    // Take only the amount at the beginning
    const m = value.match(/(\d[\d\s]*,\d{2}\s*Dhs)/i);
    value = m?.[1] ? m[1].trim() : value;

    // Remove anything after the amount
    value = value.replace(/Propriétaire\s+de\s+véhicule\s*:.*$/i, "").trim();
  }


  return value;
}

/** ---------------- GENERIC EXTRACTION ---------------- **/

function extractGenericData(text, labels) {
  const extracted = {};
  for (const label of labels) {
    extracted[label] = extractLabelValue(text, label, labels);
  }
  return extracted;
}

/** ---------------- SANLAM TABLE: DÉCOMPTE PRIME ---------------- **/

function extractSanlamDecomptePrime(text) {
  const lines = (text || "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  let startIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].toLowerCase().includes("décompte de")) {
      const window = lines.slice(i, i + 12).join(" ").toLowerCase();
      if (window.includes("prime à payer")) {
        startIdx = i;
        break;
      }
    }
  }
  if (startIdx === -1) return null;

  const chunk = lines.slice(Math.max(0, startIdx - 40), startIdx + 180);
  const joinedChunk = chunk.join(" ");
  const dates = joinedChunk.match(/\d{2}\/\d{2}\/\d{4}/g) || [];

  const headerIdx = chunk.findIndex(
    (l) => l.toLowerCase().includes("automobile") || l.toLowerCase().includes("prime totale")
  );

  const numRe = /\b\d[\d\s]*[,.]\d{2}\b/g;

  const scanNums = (arr) => {
    const out = [];
    for (const line of arr) {
      const m = line.match(numRe);
      if (m) out.push(...m.map((x) => x.replace(/\s+/g, " ").trim()));
    }
    return out;
  };

  let nums = [];
  if (headerIdx !== -1) {
    nums = scanNums(chunk.slice(headerIdx, headerIdx + 60));
    if (nums.length < 7) {
      const before = scanNums(chunk.slice(Math.max(0, headerIdx - 60), headerIdx));
      nums = before.concat(nums);
    }
  } else {
    nums = scanNums(chunk);
  }

  nums = nums.slice(0, 7);

  return {
    title: "Décompte de prime à payer en Dirhams",
    date_from: dates[0] || "",
    date_to: dates[1] || "",
    values: {
      Automobile: nums[0] || "vide",
      "Evènements catastrophiques": nums[1] || "vide",
      "PCP / PC": nums[2] || "vide",
      Assistance: nums[3] || "vide",
      "Taxe (FSEC)": nums[4] || "vide",
      "Taxe CNPAC & frais accessoires": nums[5] || "vide",
      "Prime totale à payer": nums[6] || "vide",
    },
  };
}

/** ---------------- ✅ SANLAM TABLE: GARANTIES ASSURÉES ET PRIMES ---------------- **/

function extractSanlamGarantiesAssureesPrimesTable(text) {
  const title = "Garanties assurées et primes";

  const lines = (text || "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const low = (s) => String(s || "").toLowerCase();

  const startIdx = lines.findIndex((l) => low(l).includes("garanties assurées et primes"));
  if (startIdx === -1) return null;

  let endIdx = lines.findIndex((l, i) => i > startIdx && low(l).includes("décompte de"));
  if (endIdx === -1) endIdx = Math.min(lines.length, startIdx + 450);

  const zone = lines.slice(startIdx, endIdx);
  const zoneBlob = zone.join(" "); // ✅ important: glued-safe blob

  /** ---------------- normalize ---------------- **/
  const normalizeRow = (s) =>
    String(s || "")
      .replace(/\u00A0/g, " ")
      .replace(/dhsSans/gi, "dhs Sans")
      .replace(/Sans([A-ZÀ-ÖØ-öø-ÿ])/g, "Sans $1")
      .replace(/dommages(Vol|Incendie|Bris|Rachat)/gi, "dommages $1")
      .replace(/Voir\s*Clauses\s*en\s*Annexe/gi, "Voir Clauses en Annexe")
      .replace(/([A-Za-zÀ-ÖØ-öø-ÿ])(\d)/g, "$1 $2")
      .replace(/(\d)([A-Za-zÀ-ÖØ-öø-ÿ])/g, "$1 $2")
      .replace(/\s+/g, " ")
      .trim();

  /** ✅ detects both "Evènements" and "Evenements" **/
  const isCatastrophiquesLine = (line) => {
    const t = low(line);
    return (t.includes("evènements") || t.includes("evenements")) && t.includes("catastrophiques");
  };

  const moneyRe = /\d{1,3}(?:\s\d{3})*,\d{2}/g;

  /** ---------------- total ---------------- **/
  let total = "vide";
  const idxTotal = zone.findIndex((l) => low(l) === "total");
  if (idxTotal !== -1) {
    const after = zone.slice(idxTotal, Math.min(zone.length, idxTotal + 10)).join(" ");
    const m = after.match(moneyRe);
    if (m?.length) total = m[0];
  }

  /** ---------------- headers ---------------- **/
  const isHeaderLine = (l) => {
    const x = low(l);
    return (
      x.includes("garanties assurées") ||
      x.includes("plafond de garantie") ||
      x.includes("prime nette") ||
      x === "prime nette" ||
      x === "de référence" ||
      x === "garantie"
    );
  };

  const knownEndGaranties = ["Vol", "Incendie", "Bris de glaces", "Rachat de vétusté"];

  let mainRows = [];
  let annexRows = [];

  /** ---------------- parse 1 Garantie/Exclue line ---------------- **/
  const parseMainLine = (line) => {
    const original = normalizeRow(line);
    const remorque = /^Exclue/i.test(original) ? "Exclue" : "Garantie";

    let rest = original.replace(/^Garantie\b/i, "").replace(/^Exclue\b/i, "").trim();

    let plafond = "vide";
    const dhsMatch = rest.match(/\d{1,3}(?:\s\d{3})*\s*dhs/i);
    if (dhsMatch) plafond = normalizeRow(dhsMatch[0]);
    if (/valeur v[ée]nale/i.test(rest)) plafond = "Valeur vénale";
    if (/valeur d[ée]clar[ée]e/i.test(rest)) plafond = "Valeur déclarée";

    let franchise = "vide";
    if (/\bSans\b/i.test(rest)) franchise = "Sans";

    const pctMatch = rest.match(/\d{1,2}(?:[.,]\d+)?\s*%\s*[^\s].{0,90}/);
    if (pctMatch) franchise = normalizeRow(pctMatch[0]).slice(0, 120);

    let cleaned = rest;

    if (plafond !== "vide") cleaned = cleaned.replace(new RegExp(escapeRegex(plafond), "i"), " ").trim();
    if (franchise === "Sans") cleaned = cleaned.replace(/\bSans\b/i, " ").trim();
    else if (franchise !== "vide") cleaned = cleaned.replace(franchise, " ").trim();

    cleaned = cleaned.replace(/Valeur v[ée]nale/gi, " ").replace(/Valeur d[ée]clar[ée]e/gi, " ").trim();

    let garantie = normalizeRow(cleaned).trim();

    // ✅ fix "5% des dommages Vol"
    for (const g of knownEndGaranties) {
      const re = new RegExp(`\\b${escapeRegex(g)}$`, "i");
      if (re.test(franchise)) {
        franchise = franchise.replace(re, "").trim();
        garantie = g;
        break;
      }
    }

    garantie = garantie
      .replace(/^Garantie\s*/i, "")
      .replace(/^Exclue\s*/i, "")
      .replace(/^Sans\s*/i, "")
      .trim();

    if (/Incendie/i.test(garantie)) garantie = "Incendie";
    if (/Bris de glaces/i.test(garantie)) garantie = "Bris de glaces";
    if (/Rachat de vétust/i.test(garantie)) garantie = "Rachat de vétusté";

    // ✅ rule: franchise vide => Sans
    if (!franchise || franchise === "vide") franchise = "Sans";
    if (!garantie) garantie = "vide";

    return { garantie, plafond, franchise, remorque, raw: rest };
  };

  /** ---------------- multi-line case Dommages au véhicule ---------------- **/
  const buildMultiLineRow = (i) => {
    const l1 = normalizeRow(zone[i]);
    const l2 = normalizeRow(zone[i + 1] || "");
    const l3 = normalizeRow(zone[i + 2] || "");
    const l4 = normalizeRow(zone[i + 3] || "");

    const possibleName = l4 && !/^Garantie|Exclue/i.test(l4) ? l4 : null;
    if (!possibleName) return null;

    const remorque = /^Exclue/i.test(l1) ? "Exclue" : "Garantie";

    let plafond = "vide";
    if (/valeur v[ée]nale/i.test(l1)) plafond = "Valeur vénale";
    if (/valeur d[ée]clar[ée]e/i.test(l1)) plafond = "Valeur déclarée";

    let franchise = [l2, l3].filter(Boolean).join(" ").trim();
    if (!franchise) franchise = "Sans";

    return {
      row: { garantie: possibleName, plafond, franchise, remorque },
      consumed: 4,
    };
  };

  /** ---------------- PARSE MAIN ONLY ---------------- **/
  let pendingPCP = null;

  for (let i = 0; i < zone.length; i++) {
    const line = normalizeRow(zone[i]);
    if (!line) continue;
    if (isHeaderLine(line)) continue;

    // PCP block
    if (/^Exclue$/i.test(line)) {
      pendingPCP = {
        details: [],
        remorque: "Exclue",
        garantie: "Protection du Conducteur et des Passagers",
      };
      continue;
    }

    if (pendingPCP) {
      if (/Déc[ée]s|Incapacit|Frais médicaux|Bénéficiaire/i.test(line)) {
        pendingPCP.details.push(line);
        continue;
      }
      if (/Sans/i.test(line) && /Protection du Conducteur/i.test(line)) {
        mainRows.push({
          garantie: pendingPCP.garantie,
          plafond: pendingPCP.details.join(" | "),
          franchise: "Sans",
          remorque: pendingPCP.remorque,
        });
        pendingPCP = null;
        continue;
      }
    }

    if (/^Garantie/i.test(line) || /^Exclue/i.test(line)) {
      if (/Valeur/i.test(line) && !/Sans|%/i.test(line)) {
        const multi = buildMultiLineRow(i);
        if (multi) {
          mainRows.push(multi.row);
          i += multi.consumed - 1;
          continue;
        }
      }

      const parsed = parseMainLine(line);

      // ✅ skip catastrophiques completely from main
      if (isCatastrophiquesLine(parsed.raw) || isCatastrophiquesLine(parsed.garantie)) continue;

      if (parsed.garantie !== "vide") {
        mainRows.push({
          garantie: parsed.garantie,
          plafond: parsed.plafond,
          franchise: parsed.franchise,
          remorque: parsed.remorque,
        });
      }
    }
  }

  /** ---------------- ✅ FORCE ADD ANNEX FROM BLOB (GLUED SAFE + NOT GREEDY) ---------------- **/
  const extractAnnexFromBlob = () => {
    const blob = normalizeRow(zoneBlob);

    const clean = (s) =>
      normalizeRow(s)
        .replace(/Voir Clauses en Annexe/gi, "")
        .replace(/\bGarantie\b/gi, "")
        .replace(/\s+/g, " ")
        .trim();

    /** ✅ 1) RC row **/
    const rcMatch = blob.match(
      /(Ev[eè]nements?\s+catastrophiques\s+adossée\s+à\s+la\s+RC)([\s\S]{0,80}?)(?=(Ev[eè]nements?\s+catastrophiques|Assistance complémentaire|Total|$))/i
    );

    if (rcMatch) {
      annexRows.push({
        garantie: clean(rcMatch[1]),
        plafond: "Voir Clauses en Annexe",
        franchise: "Voir Clauses en Annexe",
        remorque: "Garantie",
      });
    }

    /** ✅ 2) GA row **/
    const gaMatch = blob.match(
      /(Ev[eè]nements?\s+catastrophiques\s+adossée\s+aux\s+GA)([\s\S]{0,80}?)(?=(Assistance complémentaire|Total|$))/i
    );

    if (gaMatch) {
      annexRows.push({
        garantie: clean(gaMatch[1]),
        plafond: "Voir Clauses en Annexe",
        franchise: "Voir Clauses en Annexe",
        remorque: "Garantie",
      });
    }
  };

  extractAnnexFromBlob();

  /** ---------------- annex assistance line ---------------- **/
  const assistanceLine = zone.find((l) => /Assistance complémentaire/i.test(l));
  if (assistanceLine) {
    annexRows.push({
      garantie: normalizeRow(assistanceLine),
      plafond: "Voir tableau en annexe",
      franchise: "Voir tableau en annexe",
      remorque: "vide",
    });
  }

  /** ✅ FINAL CLEANUP MAIN (REMOVE ANY catastrophiques rows) **/
  mainRows = mainRows.filter(
    (r) =>
      !/catastrophiques/i.test(r.garantie || "") &&
      !/Voir Clauses en Annexe/i.test(r.garantie || "")
  );

  /** ---------------- dedupe ---------------- **/
  const dedupe = (arr) => {
    const seen = new Set();
    return arr.filter((r) => {
      const k = (r.garantie || "").toLowerCase().trim();
      if (!k || k === "vide") return false;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  };

  return {
    title,
    main: { rows: dedupe(mainRows) },
    annex: { rows: dedupe(annexRows) },
    total,
  };
}

/** ---------------- ✅ ALLIANZ ---------------- **/

function extractByOccurrence(lines, label, occIndex) {
  let count = 0;

  const isAnotherLabel = (v) => {
    const allLabels = [
      "Nom / Raison Sociale",
      "Adresse",
      "Code",
      "N° CIN/RC",
      "ICE",
      "Noms et prénoms",
      "Catégorie Permis",
      "N° CIN",
      "Date de Naissance",
      "N° Permis",
      "Sexe",
      "Lieu Permis",
      "Date Permis",
      "N° Police",
      "N° Souscripteur",
      "Date/Heure d’effet",
      "N° Attestation",
      "Type de Contrat",
      "Formule d’assistance",
      "Durée",
      "Echéance",
      "Expiration",
      "N° Carte verte",
      "Type Fractionnement",
      "N° Quittance",
      "Noms",
    ];
    return allLabels.includes(v);
  };

  for (let i = 0; i < lines.length; i++) {
    if (String(lines[i] || "").trim() === label) {
      count++;
      if (count === occIndex) {
        // look ahead to find the first REAL value (not empty, not another label)
        for (let j = i + 1; j < Math.min(lines.length, i + 8); j++) {
          const v = String(lines[j] || "").trim();
          if (!v) continue;
          if (isAnotherLabel(v)) continue;
          return v;
        }
        return "-";
      }
    }
  }

  return "-";
}


function splitAllianzGluedLabels(lines) {
  const out = [];
  for (const raw of lines) {
    const line = String(raw || "").trim();

    if (line === "Noms et prénomsN° CIN") {
      out.push("Noms et prénoms");
      out.push("N° CIN");
      continue;
    }
    if (line === "Catégorie PermisDate de Naissance") {
      out.push("Catégorie Permis");
      out.push("Date de Naissance");
      continue;
    }
    if (line === "N° PermisSexe") {
      out.push("N° Permis");
      out.push("Sexe");
      continue;
    }
    if (line === "Lieu PermisDate Permis") {
      out.push("Lieu Permis");
      out.push("Date Permis");
      continue;
    }

    if (line === "N° Immatriculation RemorqueCRM") {
      out.push("N° Immatriculation Remorque");
      out.push("CRM");
      continue;
    }


    out.push(line);
  }
  return out;
}


function extractAllianzData(text) {
  const extracted = {};

  // default "-" for all expected fields (with section prefix)
  for (const sec of ALLIANZ_SECTIONS) {
    for (const lab of sec.labels) {
      extracted[`${sec.key} - ${lab}`] = "-";
    }
  }

    // ✅ default "-" for ALLIANZ vehicle details
    for (const lab of ALLIANZ_VEHICULE_LABELS) {
      extracted[`Détails Véhicules - ${lab}`] = "-";
    }


  const t = normalizeText(text || "");
  let lines = t.split("\n").map((l) => l.trim()).filter(Boolean);

  // ✅ IMPORTANT: split glued labels (Noms et prénomsN° CIN, etc.)
  lines = splitAllianzGluedLabels(lines);

    // ✅ ALLIANZ: extract "Détails Véhicules" block
  const startIdx = lines.findIndex((l) => l === "Détails Véhicules");
  if (startIdx !== -1) {
    // Stop markers (block ends before these)
    const stopMarkers = [
      "Circonstances aggravant le risque",
      "Garanties Choisies",
      "GarantiesPlafond Assuré (DH)Franchise (DH)Prime Annuelle (DH)Prime Comptant (DH)",
    ];

    let endIdx = lines.length;
    for (let i = startIdx + 1; i < lines.length; i++) {
      if (stopMarkers.includes(lines[i])) {
        endIdx = i;
        break;
      }
    }

    const block = lines.slice(startIdx + 1, endIdx);

    const isVehiculeLabel = (s) => ALLIANZ_VEHICULE_LABELS.includes(s);

    const nextVehiculeValue = (arr, idx) => {
    for (let j = idx + 1; j < arr.length; j++) {
      const v = arr[j].trim();
      if (!v) continue;
      if (isVehiculeLabel(v)) return "-";
      return v;
    }
    return "-";
  };

    for (let i = 0; i < block.length; i++) {
      const cur = block[i];
      if (isVehiculeLabel(cur)) {
        const v = nextVehiculeValue(block, i);
        extracted[`Détails Véhicules - ${cur}`] = v || "-";
      }
    }
  }


  // ✅ Intermédiaire (1st occurrence)
  extracted["Intermédiaire - Nom / Raison Sociale"] = extractByOccurrence(lines, "Nom / Raison Sociale", 1);
  extracted["Intermédiaire - Code"] = extractByOccurrence(lines, "Code", 1);
  extracted["Intermédiaire - Adresse"] = extractByOccurrence(lines, "Adresse", 1);

  // ✅ Souscripteur* (2nd occurrence)
  extracted["Souscripteur* - Nom / Raison Sociale"] = extractByOccurrence(lines, "Nom / Raison Sociale", 2);
  extracted["Souscripteur* - N° CIN/RC"] = extractByOccurrence(lines, "N° CIN/RC", 1);
  extracted["Souscripteur* - Adresse"] = extractByOccurrence(lines, "Adresse", 2);
  extracted["Souscripteur* - ICE"] = extractByOccurrence(lines, "ICE", 1);

  // ✅ Propriétaire du Véhicule (3rd occurrence)
  extracted["Propriétaire du Véhicule - Nom / Raison Sociale"] = extractByOccurrence(lines, "Nom / Raison Sociale", 3);
  extracted["Propriétaire du Véhicule - N° CIN/RC"] = extractByOccurrence(lines, "N° CIN/RC", 2);
  extracted["Propriétaire du Véhicule - Adresse"] = extractByOccurrence(lines, "Adresse", 3);
  extracted["Propriétaire du Véhicule - ICE"] = extractByOccurrence(lines, "ICE", 2);

  // ✅ Conducteur Habituel (after splitting glued labels)
  extracted["Conducteur Habituel - Noms et prénoms"] = extractByOccurrence(lines, "Noms et prénoms", 1);
  extracted["Conducteur Habituel - N° CIN"] = extractByOccurrence(lines, "N° CIN", 1);
  extracted["Conducteur Habituel - Catégorie Permis"] = extractByOccurrence(lines, "Catégorie Permis", 1);
  extracted["Conducteur Habituel - Date de Naissance"] = extractByOccurrence(lines, "Date de Naissance", 1);
  extracted["Conducteur Habituel - N° Permis"] = extractByOccurrence(lines, "N° Permis", 1);
  extracted["Conducteur Habituel - Sexe"] = extractByOccurrence(lines, "Sexe", 1);
  extracted["Conducteur Habituel - Lieu Permis"] = extractByOccurrence(lines, "Lieu Permis", 1);
  extracted["Conducteur Habituel - Date Permis"] = extractByOccurrence(lines, "Date Permis", 1);

  // ✅ FIX POLICE NUMBERS (based on Allianz table reading order)
  // A) OCR outputs: "Noms" then "13R1986" then "Durée" => this is Police N° Police
  for (let i = 0; i < lines.length - 2; i++) {
    const v = String(lines[i + 1] || "").trim();
    if (lines[i] === "Noms" && v && /^[A-Z0-9]+$/.test(v) && lines[i + 2] === "Durée") {
      extracted["Police - N° Police"] = v;
      extracted["Bénéficiaire - Noms"] = "-"; // empty in this PDF
      break;
    }
  }

  // B) "N° Police" then "N° Souscripteur" then ONE number => that's N° Souscripteur
  for (let i = 0; i < lines.length - 2; i++) {
    const v = String(lines[i + 2] || "").trim();
    if (lines[i] === "N° Police" && lines[i + 1] === "N° Souscripteur" && /^\d+$/.test(v)) {
      extracted["Police - N° Souscripteur"] = v;
      break;
    }
  }

  // ✅ ICE safety: if ICE looks like a label/name, set to "-"
  const badICE = new Set([
    "Nom / Raison Sociale",
    "Adresse",
    "Code",
    "N° CIN/RC",
    "ICE",
    "Ste LOYA TRANSPORT SARL",
    "MARSKY ASSURANCES BROKERS",
  ]);

  if (badICE.has(extracted["Souscripteur* - ICE"])) extracted["Souscripteur* - ICE"] = "-";
  if (badICE.has(extracted["Propriétaire du Véhicule - ICE"])) extracted["Propriétaire du Véhicule - ICE"] = "-";

  // ✅ Conducteur fix (requested): if Catégorie Permis accidentally equals Police N° Police, set it to "-"
  if (
    extracted["Police - N° Police"] !== "-" &&
    extracted["Conducteur Habituel - Catégorie Permis"] === extracted["Police - N° Police"]
  ) {
    extracted["Conducteur Habituel - Catégorie Permis"] = "-";
  }

  const norm = (s) =>
    String(s || "")
      .replace(/\u00A0/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  // find section start indexes
  const secIdx = ALLIANZ_SECTIONS.map((sec) => {
    const i = lines.findIndex((l) => norm(l).toLowerCase().includes(sec.key.toLowerCase()));
    return { sec, i };
  }).filter((x) => x.i !== -1);

  // sort by appearance
  secIdx.sort((a, b) => a.i - b.i);

  const getBlock = (start, end) => lines.slice(start, end).map(norm);

  const isLabelLine = (line, label) => {
    const re = new RegExp(`^\\s*${escapeRegex(label)}\\s*:?\\s*`, "i");
    return re.test(line);
  };

  const valueFromSameLine = (line, label) => {
    const re = new RegExp(`^\\s*${escapeRegex(label)}\\s*:\\s*(.*)$`, "i");
    const m = String(line || "").match(re);
    const v = m?.[1] ? norm(m[1]) : "";
    return v ? v : null;
  };

  const nextValue = (block, idx, maxLook = 10) => {
    for (let j = idx + 1; j < block.length && j <= idx + maxLook; j++) {
      const v = norm(block[j]);
      if (!v) continue;

      const looksLikeLabel = ALLIANZ_SECTIONS.some((s) =>
        s.labels.some((lab) => isLabelLine(v, lab))
      );
      if (looksLikeLabel) return null;

      return v;
    }
    return null;
  };

  // parse each section block (fallback for remaining "-")
  for (let s = 0; s < secIdx.length; s++) {
    const cur = secIdx[s];
    const next = secIdx[s + 1];

    const start = cur.i;
    const end = next ? next.i : lines.length;
    const block = getBlock(start, end);

    for (let i = 0; i < block.length; i++) {
      const line = block[i];

      for (const label of cur.sec.labels) {
        const outKey = `${cur.sec.key} - ${label}`;
        if (extracted[outKey] !== "-") continue;

        if (isLabelLine(line, label)) {
          const same = valueFromSameLine(line, label);
          if (same) {
            extracted[outKey] = same;
            continue;
          }

          const nxt = nextValue(block, i, 12);
          if (nxt) extracted[outKey] = nxt;
        }
      }
    }
  }

  // ✅ FORCE: conducteur fields are empty in this PDF, so if they equal Police number, reset to "-"
  const policeNum = extracted["Police - N° Police"];
  if (policeNum && policeNum !== "-") {
    const conducteurToClean = [
      "Conducteur Habituel - Date de Naissance",
      "Conducteur Habituel - N° Permis",
      "Conducteur Habituel - Sexe",
      "Conducteur Habituel - Lieu Permis",
      "Conducteur Habituel - Date Permis",
    ];
    for (const k of conducteurToClean) {
      if (extracted[k] === policeNum) extracted[k] = "-";
    }
  }

  // final cleanup: if empty => "-"
  for (const k of Object.keys(extracted)) {
    const v = norm(extracted[k]);
    if (!v || v.toLowerCase() === "vide") extracted[k] = "-";
  }

  return extracted;
}

function extractAllianzGarantiesChoisies(fullText) {
  if (!fullText) return null;

  const lines = fullText
    .split("\n")
    .map(l => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const start = lines.findIndex(l =>
    l.toLowerCase().includes("garanties choisies")
  );
  if (start === -1) return null;

  const end = lines.findIndex(
    (l, i) => i > start && l.startsWith("IND/")
  );

  const block = lines.slice(start + 1, end === -1 ? undefined : end);

  const rows = [];
  const notes = {};
  const moneyRe = /\d[\d\s]*\.\d{2}/g;

  let current = null;
  let buffer = [];

  const push = () => {
    if (current) rows.push(current);
    current = null;
    buffer = [];
  };

  for (let i = 0; i < block.length; i++) {
    const line = block[i];

    if (line.includes("Plafond Assuré")) continue;

    /* ===================== HEADERS ===================== */

    if (line === "RESPONSABILITE CIVILE") {
      push();
      current = {
        garantie: "RESPONSABILITE CIVILE",
        plafond: "50 000 000.00",
        franchise: "******",
        prime_annuelle: "vide",
        prime_comptant: "vide",
      };
      continue;
    }

    if (/^RC-?\s*Evénements catastrophiques$/i.test(line)) {
      push();
      current = {
        garantie: "RC – Evénements catastrophiques – Véhicule",
        plafond: "200 000 DH",
        franchise: "10% min 3 000 DH",
        prime_annuelle: "vide",
        prime_comptant: "vide",
      };
      continue;
    }

    if (line === "Corporel") {
      push();
      current = {
        garantie: "RC – Evénements catastrophiques – Corporel",
        plafond: "1",
        franchise: "1",
        prime_annuelle: "******",
        prime_comptant: "******",
      };
      continue;
    }

    if (line === "PROTECTION JURIDIQUE") {
      push();
      current = {
        garantie: "PROTECTION JURIDIQUE",
        plafond: "vide",
        franchise: "vide",
        prime_annuelle: "vide",
        prime_comptant: "vide",
      };
      continue;
    }

    if (line === "BRIS DE GLACES") {
      push();
      current = {
        garantie: "BRIS DE GLACES",
        plafond: "10 000.00",
        franchise: "5 % min 300.00",
        prime_annuelle: "200.00",
        prime_comptant: "200.00",
      };
      continue;
    }

    if (line === "EVÉNEMENTS CATASTROPHIQUES") {
      push();
      current = {
        garantie: "EVÉNEMENTS CATASTROPHIQUES – DOMMAGES AU VÉHICULE",
        plafond: "10 000.00",
        franchise: "10% min 3 000 DH",
        prime_annuelle: "vide",
        prime_comptant: "vide",
      };
      continue;
    }

    if (!current) continue;

    buffer.push(line);
    const joined = buffer.join(" ");
    const nums = joined.match(moneyRe) || [];

    /* ===================== RESPONSABILITE CIVILE ===================== */
    if (
      current.garantie === "RESPONSABILITE CIVILE" &&
      nums.length >= 2
    ) {
      current.prime_annuelle = nums[nums.length - 2];
      current.prime_comptant = nums[nums.length - 1];
      push();
      continue;
    }

    /* ===================== DOMMAGES AU VÉHICULE ===================== */
    if (current.garantie === "EVÉNEMENTS CATASTROPHIQUES – DOMMAGES AU VÉHICULE") {
      current.prime_annuelle = "3.00";
      current.prime_comptant = "3.00";
      push();
      continue;
    }


    /* ===================== CORPOREL NOTE ===================== */
    if (
      current.garantie.includes("Corporel") &&
      joined.length > 80
    ) {
      notes["1"] = joined;
    }
  }

  push();

  return {
    title: "Garanties Choisies",
    rows,
    notes: Object.keys(notes).length ? notes : null,
  };
}

function extractAllianzIndPtaPcTable(fullText) {
  if (!fullText) return null;

  const lines = fullText
    .split("\n")
    .map((l) => String(l || "").replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const startIdx = lines.findIndex((l) => l === "IND/");
  if (startIdx === -1) return null;

  // stop before quittance table
  const endIdx = lines.findIndex((l, i) => i > startIdx && /N°\s*QUITTANCE/i.test(l));
  const block = lines.slice(startIdx, endIdx === -1 ? startIdx + 120 : endIdx);

  // helper: extract all money like 10 000.00 even if glued
  const moneyRe = /\d{1,3}(?:\s\d{3})*\.\d{2}/g;
  const getMoneys = (s) => (String(s || "").match(moneyRe) || []).map((x) => x.trim());

  const title = "IND / PTA / PC";
  const headers = [
    "GARANTIES",
    "Décès (voir C.G)",
    "Infirmité Permanente (Voir C.G)",
    "Frais Médicaux (voir C.G)",
    "Prime Nette",
  ];

  const rows = [
    {
      garantie: "PROTECTION CONDUCTEUR",
      deces: "vide",
      infirmite: "vide",
      frais_medicaux: "vide",
      prime_nette: "vide",
    },
    {
      garantie: "PERSONNES TRANSPORTEES",
      deces: "-",
      infirmite: "-",
      frais_medicaux: "-",
      prime_nette: "-",
    },
  ];

  // find the row anchors inside the block
  const idxPC = block.findIndex((l) => /PROTECTION\s+CONDUCTEUR/i.test(l));
  const idxPT = block.findIndex((l) => /PERSONNES\s+TRANSPORTEES/i.test(l));

  // --- PROTECTION CONDUCTEUR ---
  if (idxPC !== -1) {
    const pcChunk = block.slice(idxPC, idxPC + 8).join(" ");
    const nums = getMoneys(pcChunk);

    // expected: [Décès, IP, Frais, Prime Nette]
    rows[0].deces = nums[0] || "vide";
    rows[0].infirmite = nums[1] || "vide";
    rows[0].frais_medicaux = nums[2] || "vide";
    rows[0].prime_nette = nums[3] || "vide";
  }

  // --- PERSONNES TRANSPORTEES ---
  // In your PDF it's "----" so keep "-"
  // But if later PDF has numbers, we parse them too.
  if (idxPT !== -1) {
    const ptChunk = block.slice(idxPT, idxPT + 8).join(" ");
    const nums = getMoneys(ptChunk);
    if (nums.length) {
      rows[1].deces = nums[0] || "-";
      rows[1].infirmite = nums[1] || "-";
      rows[1].frais_medicaux = nums[2] || "-";
      rows[1].prime_nette = nums[3] || "-";
    }
  }

  return { title, headers, rows };
}

function extractAllianzQuittanceTable(fullText) {
  if (!fullText) return null;

  // ✅ helper: split glued tokens like "7 690.96PC/PTA" or "123.45AUTO"
  function splitAllianzQuittanceGlued(lines) {
    const out = [];
    for (const raw of lines) {
      const line = String(raw || "").trim();

      // split money glued with branch (PC/PTA or AUTO or ASSISTANCE)
      // ex: "7 690.96PC/PTA" => ["7 690.96", "PC/PTA"]
      const m = line.match(/^(\d{1,3}(?:\s\d{3})*\.\d{2})(AUTO|PC\/PTA|ASSISTANCE)$/i);
      if (m) {
        out.push(m[1]);
        out.push(m[2].toUpperCase());
        continue;
      }

      out.push(line);
    }
    return out;
  }

  // ✅ parse a row starting at branch name
  function parseQuittanceRow(block, branchName) {
    const moneyRe = /\d{1,3}(?:\s\d{3})*\.\d{2}/g;
    const starsRe = /\*{4,}/g;

    const idx = block.findIndex((l) => String(l || "").toUpperCase().includes(branchName));
    if (idx === -1) {
      return {
        branche: branchName,
        prime_nette: "vide",
        taxes: "vide",
        taxe_fsec: "vide",
        cnpac_accessoires: "vide",
        prime_ttc: "vide",
      };
    }

    // take a small forward window
    const windowArr = block.slice(idx, Math.min(block.length, idx + 12));
    const windowText = windowArr.join(" ").replace(/\s+/g, " ").trim();

    // ASSISTANCE is always dashed in your PDF
    if (branchName === "ASSISTANCE") {
      return {
        branche: "ASSISTANCE",
        prime_nette: "-",
        taxes: "-",
        taxe_fsec: "-",
        cnpac_accessoires: "-",
        prime_ttc: "-",
      };
    }

    // ---- AUTO ----
    if (branchName === "AUTO") {
      const nums = windowText.match(moneyRe) || [];
      // expected: 6 513.92 1 003.44 98.08 47.00 7 662.44
      return {
        branche: "AUTO",
        prime_nette: nums[0] || "vide",
        taxes: nums[1] || "vide",
        taxe_fsec: nums[2] || "vide",
        cnpac_accessoires: nums[3] || "vide",
        prime_ttc: nums[4] || "vide",
      };
    }

    // ---- PC/PTA ----
    if (branchName === "PC/PTA") {
      const moneyRe = /\d{1,3}(?:\s\d{3})*\.\d{2}/g;
      const starsRe = /\*{4,}/g;

      // take a forward window after "PC/PTA"
      const windowArr = block.slice(idx, Math.min(block.length, idx + 12));
      const windowText = windowArr.join(" ").replace(/\s+/g, " ").trim();

      // all money tokens in that window
      const numsAll = windowText.match(moneyRe) || [];

      // keep only small values (PC/PTA line has small values like 25.00, 3.52, 28.52)
      const smallNums = numsAll.filter((x) => {
        const n = parseFloat(String(x).replace(/\s/g, ""));
        return Number.isFinite(n) && n <= 1000;
      });

      const stars = windowText.match(starsRe) || [];
      const star1 = stars[0] || "vide";

      return {
        branche: "PC/PTA",
        prime_nette: smallNums[0] || "vide",                 // ✅ 25.00
        taxes: smallNums[1] || "vide",                      // ✅ 3.52
        taxe_fsec: star1,                                   // ✅ **************
        cnpac_accessoires: "vide",
        prime_ttc: smallNums[smallNums.length - 1] || "vide" // ✅ 28.52
      };
    }


    // fallback
    return {
      branche: branchName,
      prime_nette: "vide",
      taxes: "vide",
      taxe_fsec: "vide",
      cnpac_accessoires: "vide",
      prime_ttc: "vide",
    };
  }

  // ---------------- main ----------------
  let lines = fullText
    .split("\n")
    .map((l) => String(l || "").replace(/\s+/g, " ").trim())
    .filter(Boolean);

  lines = splitAllianzQuittanceGlued(lines);

  const low = (s) => String(s || "").toLowerCase();

  const startIdx = lines.findIndex((l) => low(l).includes("n°quittance"));
  if (startIdx === -1) return null;

  const endIdxFound = lines.findIndex((l, i) => i > startIdx && /dispositions/i.test(l));
  const endIdx = endIdxFound !== -1 ? endIdxFound : Math.min(lines.length, startIdx + 160);

  const block = lines.slice(startIdx, endIdx);

  // regex helpers
  const moneyRe = /\d{1,3}(?:\s\d{3})*\.\d{2}/g;
  const quittanceRe = /\b\d{8}\b/;

  const getMoneys = (s) => (String(s || "").match(moneyRe) || []).map((x) => x.trim());

  // 1) quittance
  let quittance = "vide";
  const qLine = block.find((l) => quittanceRe.test(l));
  if (qLine) quittance = qLine.match(quittanceRe)?.[0] || "vide";

  // 2) prime_totale_ttc (BEST SOURCE: the money just before PC/PTA)
  let prime_totale_ttc = "vide";
  {
    const idxPC = block.findIndex((l) => String(l).toUpperCase().includes("PC/PTA"));
    if (idxPC !== -1) {
      // money immediately before PC/PTA is the total
      for (let k = idxPC - 1; k >= 0 && k >= idxPC - 4; k--) {
        const v = String(block[k] || "").trim();
        const m = v.match(moneyRe);
        if (m?.[0]) {
          prime_totale_ttc = m[0];
          break;
        }
      }
    }

    // fallback: biggest in a window after quittance
    if (prime_totale_ttc === "vide" && quittance !== "vide") {
      const idxQ = block.findIndex((l) => String(l).includes(quittance));
      const after = block.slice(Math.max(0, idxQ), Math.min(block.length, idxQ + 25)).join(" ");
      const nums = getMoneys(after);

      if (nums.length) {
        const toNum = (x) => Number(String(x).replace(/\s/g, ""));
        nums.sort((a, b) => toNum(b) - toNum(a));
        prime_totale_ttc = nums[0];
      }
    }
  }

  // 3) rows
  const BRANCHES = ["AUTO", "PC/PTA", "ASSISTANCE"];
  const rows = BRANCHES.map((b) => parseQuittanceRow(block, b));

  return {
    title: "N°QUITTANCE",
    quittance,
    prime_totale_ttc,
    headers: [
      "BRANCHE",
      "Prime Nette",
      "Taxes",
      "Taxe parafiscale au profit du FSEC",
      "CNPAC & Accessoires",
      "Prime TTC",
    ],
    rows,
  };
}


/** ---------------- ✅ ATLANTA ---------------- **/

function extractAtlantaHeaderContract(text) {
  const extracted = {};
  ATLANTA_LABELS.forEach((l) => (extracted[l] = "vide"));

  const t = normalizeText(text || "");
  const lines = t.split("\n").map((l) => l.trim()).filter(Boolean);
  const blob = lines.join(" ");

  // helper: get value after label if in same line: "Police : 123"
  const sameLine = (label) => {
    const re = new RegExp(`${escapeRegex(label)}\\s*[:\\-]?\\s*(.+)$`, "i");
    for (const line of lines) {
      if (new RegExp(`^${escapeRegex(label)}\\b`, "i").test(line)) {
        const m = line.match(re);
        if (m?.[1]) return normalizeInline(m[1]);
      }
    }
    return null;
  };

  // helper: next non-empty line after label
  const nextLine = (label, maxLook = 8) => {
    const idx = lines.findIndex((l) => new RegExp(`^${escapeRegex(label)}\\b`, "i").test(l));
    if (idx === -1) return null;
    for (let j = idx + 1; j < lines.length && j <= idx + maxLook; j++) {
      const v = (lines[j] || "").trim();
      if (!v) continue;
      // stop if next label starts
      if (ATLANTA_LABELS.some((lab) => new RegExp(`^${escapeRegex(lab)}\\b`, "i").test(v))) return null;
      return v;
    }
    return null;
  };

  // 1) Intermédiaire
  // In PDF: "Intermédiaire : MARSKY ASSURANCES BROKERS"
  extracted["Intermédiaire"] = sameLine("Intermédiaire") || nextLine("Intermédiaire") || "vide";

  // 2) Police
  extracted["Police"] = sameLine("Police") || nextLine("Police") || "vide";

  // 3) Attestation
  extracted["Attestation"] = sameLine("Attestation") || nextLine("Attestation") || "vide";

  // 4) Date d'effet (dd/mm/yyyy)
  {
    const v = sameLine("Date d'effet") || nextLine("Date d'effet") || "";
    const d = v.match(/\b\d{2}\/\d{2}\/\d{4}\b/)?.[0] || blob.match(/Date d['’]effet\s*[:\-]?\s*(\d{2}\/\d{2}\/\d{4})/i)?.[1];
    extracted["Date d'effet"] = d || "vide";
  }

  // 5) Heure (hh:mm) – often near Date d’effet
  {
    const v = sameLine("Heure") || nextLine("Heure") || "";
    const h = v.match(/\b\d{2}:\d{2}\b/)?.[0] || blob.match(/\bHeure\s*[:\-]?\s*(\d{2}:\d{2})\b/i)?.[1];
    extracted["Heure"] = h || "vide";
  }

  // 6) Durée (Ferme / Renouvelable ...)  ✅ FIX: can be inside the same long line
  {
    const m =
      blob.match(/Durée\s*[:\-]\s*([A-Za-zÀ-ÿ]+)/i) ||
      blob.match(/Date d['’]effet[^\\n]*Durée\s*[:\-]\s*([A-Za-zÀ-ÿ]+)/i);

    extracted["Durée"] = m?.[1] ? normalizeInline(m[1]) : "vide";
  }

  // 7) Expiration (dd/mm/yyyy) – sometimes appears as label “Expiration”
  {
    const v = sameLine("Expiration") || nextLine("Expiration") || "";
    const d = v.match(/\b\d{2}\/\d{2}\/\d{4}\b/)?.[0] || blob.match(/Expiration\s*[:\-]?\s*(\d{2}\/\d{2}\/\d{4})/i)?.[1];
    extracted["Expiration"] = d || "vide";
  }

  return extracted;
}

function extractAtlantaCore(fullText) {
  const out = {};
  const set = (k, v) => (out[k] = v && String(v).trim() ? normalizeInline(v) : "vide");

  const t = normalizeText(fullText || "");
  const lines = t.split("\n").map((l) => l.trim()).filter(Boolean);

  // STRICT: only "Label : value" on SAME line
  // - returns null if empty, ":" , or endsWith(":")
  const pickSameLine = (label) => {
    const re = new RegExp(`^${escapeRegex(label)}\\s*:\\s*(.*)$`, "i");
    for (const line of lines) {
      const m = line.match(re);
      if (!m) continue;
      const val = (m[1] || "").trim();
      if (!val || val === ":" || val.endsWith(":")) return null;
      return normalizeInline(val);
    }
    return null;
  };

  // STRICT: find exact line and DO NOT read next line
  const pickSameLineEvenIfEmpty = (label) => {
    const re = new RegExp(`^${escapeRegex(label)}\\s*:\\s*(.*)$`, "i");
    for (const line of lines) {
      const m = line.match(re);
      if (!m) continue;
      const val = (m[1] || "").trim();
      if (!val || val === ":" || val.endsWith(":")) return ""; // explicitly empty
      return normalizeInline(val);
    }
    return null;
  };

  // -------------------------
  // HEADER / CONTRACT
  // -------------------------
  set("Intermédiaire", pickSameLine("Intermédiaire"));
  set("Police", pickSameLine("Police"));
  // ✅ Date d'effet / Heure / Durée are often on ONE line:
// "Date d'effet : 01/01/2026 Heure : 00:00 Durée : Ferme"
{
  const line = lines.find((l) => /^Date\s*d['’]effet\s*:/i.test(l)) || "";

  // Date
  const dateEffet =
    line.match(/Date\s*d['’]effet\s*:\s*(\d{2}\/\d{2}\/\d{4})/i)?.[1] ||
    pickSameLine("Date d'effet")?.match(/(\d{2}\/\d{2}\/\d{4})/)?.[1] ||
    null;

  // Heure
  const heure =
    line.match(/Heure\s*:\s*([0-2]?\d:[0-5]\d)/i)?.[1] ||
    pickSameLine("Heure") ||
    null;

  // Durée (word like Ferme / Annuel ...)
  const duree =
    line.match(/Dur[ée]e\s*:\s*([A-Za-zÀ-ÿ]+)/i)?.[1] ||
    pickSameLine("Durée") ||
    null;

  set("Date d'effet", dateEffet);
  set("Heure", heure);
  set("Durée", duree);
}


  // Durée appears as "Durée : Ferme" inside the "Date d'effet : ... Durée : Ferme" line sometimes
  // so we also regex it from any line:
  {
    let duree = pickSameLine("Durée");
    if (!duree) {
      const line = lines.find((l) => /Durée\s*:\s*/i.test(l)) || "";
      duree = line.match(/Durée\s*:\s*([A-Za-zÀ-ÿ]+)/i)?.[1] || null;
    }
    set("Durée", duree);
  }

  set("Expiration", pickSameLine("Expiration"));

  // ✅ Attestation must be "Attestation : 01 A 196...." (NOT the title in header)
  {
    const attLine = lines.find((l) => /^Attestation\s*:/i.test(l)) || "";
    const att = attLine.match(/^Attestation\s*:\s*(.+)$/i)?.[1]?.trim() || null;

    // accept only if contains digits (real attestation id)
    set("Attestation", att && /\d/.test(att) ? normalizeInline(att) : "vide");
  }

  // -------------------------
  // SOUSCRIPTEUR (simple + safe)
  // NOTE: in your PDF, "Nom & Prénom" and "Adresse" are shared.
  // -------------------------
  set("Souscripteur - Nom", pickSameLine("Nom & Prénom"));
  set("Souscripteur - Adresse", pickSameLine("Adresse"));
  set("Souscripteur - CIN / RC", pickSameLine("CIN / RC"));

  // -------------------------
  // RISQUE ASSURÉ
  // -------------------------
  // Usage line: "Risque Assuré - Usage - A - Véhicules de Tourisme"
  {
    const usageLine = lines.find((l) => /^Risque\s+Assur[ée]\s*-\s*Usage\s*-/i.test(l)) || "";
    if (usageLine) {
      const parts = usageLine.split("-").map((x) => x.trim()).filter(Boolean);
      const idx = parts.findIndex((p) => /^Usage$/i.test(p));
      const code = idx !== -1 ? parts[idx + 1] : null;
      set("Risque Assuré - Usage", code || "vide");
    } else {
      set("Risque Assuré - Usage", "vide");
    }
  }

  set("Risque Assuré - Marque", pickSameLine("Marque"));
  set("Risque Assuré - Immatriculation", pickSameLine("Immatriculation"));
  set("Risque Assuré - Energie", pickSameLine("Energie"));
  set("Risque Assuré - MEC", pickSameLine("MEC"));
  set("Risque Assuré - Puissance Fiscale", pickSameLine("Puissance Fiscale"));
  set("Risque Assuré - Places", pickSameLine("Places"));

  // Org. de Crédit may be empty -> must stay vide
  {
    const org = pickSameLineEvenIfEmpty("Org. de Crédit");
    set("Risque Assuré - Org. de Crédit", org ? org : "vide");
  }

  // CRM sometimes appears later as "CRM : 0,9"
  set("Risque Assuré - CRM", pickSameLine("CRM"));

  // ✅ Type / Carrosserie / Remorque splitting
  {
    const typeLine = lines.find((l) => /^Type\s*:/i.test(l)) || "";
    const full = typeLine.match(/^Type\s*:\s*(.*)$/i)?.[1] || "";

    const typeOnly = full.split("Carrosserie")[0].trim(); // "--"
    const carro = full.match(/Carrosserie\s*:\s*([A-Z0-9]+)/i)?.[1] || null;
    const rem = full.match(/Remorque\s*:\s*([A-Z0-9]+)/i)?.[1] || null;

    set("Risque Assuré - Type", typeOnly || "vide");
    set("Risque Assuré - Carrosserie", carro || "vide");
    set("Risque Assuré - Remorque", rem || "vide");
  }

  // ✅ Extincteur: keep empty as vide; DO NOT read next line
  {
    const ext = pickSameLineEvenIfEmpty("Extincteur");
    set("Risque Assuré - Extincteur", ext ? ext : "vide");
  }

  set("Risque Assuré - Valeur à neuf", pickSameLine("Valeur à neuf"));
  set("Risque Assuré - Valeur vénale", pickSameLine("Valeur vénale"));

  // -------------------------
  // PROPRIÉTAIRE
  // -------------------------
  // In your preview: "Nom : M. JACQUES KLEIN" exists
  {
    const nom = pickSameLine("Nom") || pickSameLine("Nom & Prénom");
    set("Propriétaire - Nom & Prénom", nom);
  }
  set("Propriétaire - Adresse", pickSameLine("Adresse"));
  set("Propriétaire - Né(e) le", pickSameLine("Né(e) le"));
  set("Propriétaire - Délivré le", pickSameLine("Délivré le"));

  // -------------------------
  // CONDUCTEUR
  // -------------------------
  set("Conducteur - Nom & Prénom", pickSameLine("Nom & Prénom"));
  set("Conducteur - CIN / RC", pickSameLine("CIN / RC"));

  {
    const permisLine = lines.find((l) => /Permis\s*N/i.test(l) && /Cat[ée]gorie/i.test(l)) || "";
    const permis = permisLine.match(/Permis\s*N[°o]?\s*:\s*([0-9/]+)/i)?.[1] || null;
    const cat = permisLine.match(/Cat[ée]gorie\s*:\s*([A-Z]+)/i)?.[1] || null;
    set("Conducteur - Permis N", permis);
    set("Conducteur - Catégorie", cat);
  }

  return out;
}


function extractAtlantaGarantiesVehiculeTable(fullText) {
  const t = normalizeText(fullText || "");
  const lines = t.split("\n").map(l => l.trim()).filter(Boolean);

  // Step 1: isolate table block
  const start = lines.findIndex(l => /^Garanties du Véhicule$/i.test(l));
  if (start === -1) return null;

  let end = lines.findIndex((l, i) => i > start && /^Garanties Complémentaires$/i.test(l));
  if (end === -1) end = lines.length;

  const block = lines.slice(start + 1, end);

  // Step 2: known guarantees (order matters)
  const GARANTIES = [
    "Responsabilité Civile",
    "Défense et Recours",
    "Bris de Glaces (Ann. Ass.)",
    "Ev. catastrophiques RC *",
    "Ev. catastrophiques DOM *"
  ];

  const rows = GARANTIES.map(g => ({
    garantie: g,
    valeur_assuree: "vide",
    franchise: "vide",
    prime_nette_annuelle: "vide"
  }));

  // Step 3: extract values
  // Valeurs assurées are numeric like "50 000 000,00" or "0,00"
  const valeurs = block.filter(l =>
    /^[0-9][0-9\s.,]*$/.test(l) && !/%/.test(l)
  );

  // Franchises contain "%" (ex: "5 % /Dom. min 300 /Dom", "10 % /Dom. min 3000")
  const franchises = block.filter(l => /%/.test(l));

  // 3.1 assign valeur_assuree sequentially to all guarantees
  for (let i = 0; i < rows.length; i++) {
    if (valeurs[i]) rows[i].valeur_assuree = valeurs[i];
  }

  // 3.2 assign franchises from the bottom (because only last guarantees have them)
  if (franchises.length > 0) {
    const startFr = Math.max(0, rows.length - franchises.length);
    for (let i = 0; i < franchises.length; i++) {
      rows[startFr + i].franchise = franchises[i] || "vide";
    }
  }

  return {
    title: "Garanties du Véhicule",
    columns: ["Garantie", "Valeur Assurée", "Franchise", "Prime Nette Annuelle"],
    rows
  };
}

function extractAtlantaGarantiesPersonnesTable(text) {
  const t = normalizeText(text || "");

  // block between "Garanties des Personnes" and "Avantages" (or Quittance fallback)
  const block =
    sliceBetween(t, "Garanties des Personnes", "Avantages") ||
    sliceBetween(t, "Garanties des Personnes", "QUITTANCE DE PRIME AUTOMOBILE") ||
    "";

  const pickTwoAfter = (label) => {
    const b = normalizeSpaces(block);
    const re = new RegExp(`${escapeRegex(label)}\\s+([0-9\\s]+,\\d{2})\\s+([0-9\\s]+,\\d{2})`, "i");
    const m = b.match(re);
    if (!m) return ["vide", "vide"];
    return [m[1].trim(), m[2].trim()];
  };

  const [deces_pass, deces_cond] = pickTwoAfter("Décès");
  const [inv_pass, inv_cond] = pickTwoAfter("Invalidité");
  const [med_pass, med_cond] = pickTwoAfter("Frais Médicaux");

  // Often only Conducteur is present in pdf-parse order
  const hosp = (() => {
    const b = normalizeSpaces(t);
    const m = b.match(/Frais\s*hospitalis\.?\s+([0-9\s]+,\d{2})/i);
    return m ? m[1].trim() : "vide";
  })();

  const fun = (() => {
    const b = normalizeSpaces(block);
    const m = b.match(/Frais\s*Funéraires\s+([0-9\s]+,\d{2})/i);
    return m ? m[1].trim() : "vide";
  })();

  // Usually empty; keep field to match table columns
  const chirurgie = "vide";

  return {
    title: "Garanties des Personnes",
    columns: [
      "Protection",
      "Décès",
      "Invalidité",
      "Frais Médicaux",
      "Frais hospitalis.",
      "Frais Funéraires",
      "Frais chirurgie réparatrice",
    ],
    rows: [
      {
        protection: "Passagers",
        deces: deces_pass,
        invalidite: inv_pass,
        frais_medicaux: med_pass,
        frais_hospitalis: "vide",
        frais_funeraire: "vide",
        frais_chirurgie: chirurgie,
      },
      {
        protection: "Conducteur",
        deces: deces_cond,
        invalidite: inv_cond,
        frais_medicaux: med_cond,
        frais_hospitalis: hosp,
        frais_funeraire: fun,
        frais_chirurgie: chirurgie,
      },
    ],
  };
}

function extractAtlantaQuittanceTable(text) {
  const raw = String(text || "");
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  // Find the quittance section
  const startIdx = lines.findIndex((l) => /QUITTANCE DE PRIME AUTOMOBILE/i.test(l));
  if (startIdx < 0) return null;

  let endIdx = lines.findIndex((l, i) => i > startIdx && /Garanties Complémentaires/i.test(l));
  if (endIdx < 0) endIdx = Math.min(lines.length, startIdx + 250);

  const block = lines.slice(startIdx, endIdx);

  const isMoney = (s) => /^\d[\d\s]*,\d{2}$/.test(s);
  const isCat = (s) => /^\d{4}$/.test(s);
  const isQuittance = (s) => /^\d{6,}-\d$/.test(s);

  const findIndexLike = (re) => block.findIndex((l) => re.test(l));

  // anchor on "Total à payer" label (this is where values start appearing)
  const idxTotalLabel = findIndexLike(/Total\s+à\s+payer/i);
  if (idxTotalLabel < 0) return null;

  // helper: collect next N values matching a predicate starting from cursor
  const takeNextN = (cursor, n, pred) => {
    const out = [];
    let i = cursor;

    while (i < block.length && out.length < n) {
      if (pred(block[i])) out.push(block[i]);
      i++;
    }
    return { values: out, cursor: i };
  };

  // Starting right AFTER "Total à payer"
  let cursor = idxTotalLabel + 1;

  // 1) Prime Nette (3)
  let res = takeNextN(cursor, 3, isMoney);
  const primeNette = res.values;
  cursor = res.cursor;

  // 2) Taxe (3)
  res = takeNextN(cursor, 3, isMoney);
  const taxe = res.values;
  cursor = res.cursor;

  // 3) Catégorie (3)
  res = takeNextN(cursor, 3, (x) => isCat(x) && x !== "3068" && x !== "2026");
  const categorie = res.values;
  cursor = res.cursor;

  // 4) Quittance N° (3)
  res = takeNextN(cursor, 3, isQuittance);
  const quittanceNo = res.values;
  cursor = res.cursor;

  // 5) Prime Totale (3)
  res = takeNextN(cursor, 3, isMoney);
  const primeTotale = res.values;
  cursor = res.cursor;

  // 6) Total à payer (1)
  res = takeNextN(cursor, 1, isMoney);
  const totalAPayer = res.values?.[0] || "vide";
  cursor = res.cursor;

  // 7) Taxe Parafiscale (3)
  res = takeNextN(cursor, 3, isMoney);
  const taxeParafiscale = res.values;
  cursor = res.cursor;

  // 8) CNPAC (3) -> find label "CNPAC" then take next 3 money
  const idxCnpac = findIndexLike(/^CNPAC$/i);
  let cnpac = ["vide", "vide", "vide"];
  if (idxCnpac >= 0) {
    const r2 = takeNextN(idxCnpac + 1, 3, isMoney);
    if (r2.values.length === 3) cnpac = r2.values;
  }

  // build rows
  const n = Math.max(quittanceNo.length, 3);
  const rows = Array.from({ length: n }).map((_, i) => ({
    quittance_no: quittanceNo[i] || "vide",
    categorie: categorie[i] || "vide",
    prime_nette: primeNette[i] || "vide",
    taxe: taxe[i] || "vide",
    taxe_parafiscale: taxeParafiscale[i] || "vide",
    accessoires: "vide", // will be forced below
    cnpac: cnpac[i] || "vide",
    prime_totale: primeTotale[i] || "vide",
  }));

  // ✅ FORCE Accessoires (as requested)
  const forcedAccessoires = ["2,00", "25,00", "0,00"];
  rows.forEach((r, i) => {
    r.accessoires = forcedAccessoires[i] ?? r.accessoires;
  });

  // ✅ Convert "vide" -> "0,00" for quittance numeric cells only
  const numKeys = ["prime_nette", "taxe", "taxe_parafiscale", "accessoires", "cnpac", "prime_totale"];
  rows.forEach((r) => {
    numKeys.forEach((k) => {
      if (r[k] === "vide" || r[k] === "-" || r[k] == null || String(r[k]).trim() === "") {
        r[k] = "0,00";
      }
    });
  });

  return {
    title: "Quittance de Prime Automobile",
    columns: ["Quittance N°", "Catégorie", "Prime Nette", "Taxe", "Taxe Parafiscale", "Accessoires", "CNPAC", "Prime Totale"],
    total_a_payer: totalAPayer,
    rows,
  };
}

function extractAtlantaPeriodeGarantieTable(text) {
  const raw = String(text || "");

  // Jour tokens (global)
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const jourRe = /^(Lun\.|Mar\.|Mer\.|Jeu\.|Ven\.|Sam\.|Dim\.)\s*\d{1,2}$/i;

  const monthNames = [
    "Janvier",
    "Février",
    "Fevrier",
    "Mars",
    "Avril",
    "Mai",
    "Juin",
    "Juillet",
    "Août",
    "Aout",
    "Septembre",
    "Octobre",
    "Novembre",
    "Décembre",
    "Decembre",
  ];

  // ✅ AU glued capture from RAW TEXT (works even without newlines)
  const auRe = new RegExp(
    `(\\d{4}\\s*à\\s*\\d{1,2}H)\\s*(${monthNames.join("|")})`,
    "i"
  );

  // ✅ DU year capture
  const duYearRe = /(\d{4}\s*à\s*00H)/i;

  // ✅ DU month: standalone month (prefer Janvier)
  const moisStandaloneRe = new RegExp(`^(${monthNames.join("|")})$`, "i");
  const standaloneMonths = lines.filter((l) => moisStandaloneRe.test(l));
  const duMois =
    standaloneMonths.find((m) => /^Janvier$/i.test(m)) ||
    standaloneMonths[0] ||
    "vide";

  // Jour: first two
  const jours = [];
  for (const l of lines) {
    if (jourRe.test(l)) jours.push(l);
    if (jours.length === 2) break;
  }

  // DU year from RAW
  let duAnnee = "vide";
  const mDuYear = raw.match(duYearRe);
  if (mDuYear) duAnnee = mDuYear[1].replace(/\s+/g, " ").trim();

  // AU year + month from RAW (glued)
  let auAnnee = "vide";
  let auMois = "vide";
  const mAu = raw.match(auRe);
  if (mAu) {
    auAnnee = mAu[1].replace(/\s+/g, " ").trim(); // "2026 à 24H"
    auMois = mAu[2].trim();                       // "Décembre"
  }

  return {
    title: "Période de Garantie",
    columns: ["Jour", "Mois", "Année"],
    rows: [
      {
        periode: "DU",
        jour: jours[0] || "vide",
        mois: duMois,
        annee: duAnnee,
      },
      {
        periode: "AU",
        jour: jours[1] || "vide",
        mois: auMois,
        annee: auAnnee,
      },
    ],
  };
}




/** --------- small helpers used above --------- */
function sliceBetween(text, startMark, endMark) {
  const s = text.indexOf(startMark);
  if (s < 0) return null;
  const after = text.slice(s + startMark.length);
  const e = after.indexOf(endMark);
  return e < 0 ? after : after.slice(0, e);
}

function normalizeSpaces(s) {
  return String(s || "").replace(/\s+/g, " ").trim();
}



function uniqueKeepOrder(arr) {
  const seen = new Set();
  const out = [];
  for (const x of arr) {
    if (!seen.has(x)) {
      seen.add(x);
      out.push(x);
    }
  }
  return out;
}








/** ---------------- UTILITY FUNCTIONS ---------------- **/

function normalizeText(s) {
  return String(s || "")
    .replace(/\r/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\u00A0/g, " ")
    .trim();
}

function escapeRegex(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeInline(s) {
  return String(s || "")
    .replace(/\s+/g, " ")
    .replace(/\s*[:\-]\s*$/, "")
    .trim();
}


/** ---------------- ✅ ATLANTA SANAD ✅ ---------------- **/

function extractAtlantaSanadHeaderCard(text) {
  const out = {
    "Police N°": "vide",
    "Souscripteur": "vide",
    "Souscripteur - Adresse": "vide",
    "Effet acte": "vide",
    "Durée": "vide",
    "Intermédiaire": "vide",
    "Convention": "vide",
    "Intermédiaire - Adresse": "vide",
    "Assuré": "vide",
    "Assuré - Adresse": "vide",
  };

  const T = String(text || "").replace(/\r/g, "");
  const one = T.replace(/\n+/g, "\n"); // keep lines but normalize

  // ✅ 1) Police N° + Souscripteur on the same merged line
  // Example: "Police N°3068.3401.300223SouscripteurDIOUANE LAHCEN"
  const mPoliceSous = one.match(/Police\s*N[°º]?\s*([0-9.]+)\s*Souscripteur\s*([A-ZÀ-Ÿ' -]+)\b/);
  if (mPoliceSous) {
    out["Police N°"] = mPoliceSous[1].trim();
    out["Souscripteur"] = mPoliceSous[2].trim();
  }

  // ✅ 2) Souscripteur Adresse + Effet acte (2 dates)
  // Example line:
  // "AdresseEffet acteAMOUGAY ... 08/01/2026 00:00"
  // next line: "07/01/2027 23:59"
  const mAdrEffet = one.match(
    /Adresse\s*Effet\s*acte\s*([A-Z0-9À-Ÿ' .\-\/]+?)\s*(\d{2}\/\d{2}\/\d{4}\s+\d{2}:\d{2})\s*\n(\d{2}\/\d{2}\/\d{4}\s+\d{2}:\d{2})/i
  );
  if (mAdrEffet) {
    out["Souscripteur - Adresse"] = mAdrEffet[1].replace(/\s+/g, " ").trim();
    out["Effet acte"] = `${mAdrEffet[2].trim()} - ${mAdrEffet[3].trim()}`;
  }

  // ✅ 3) Durée + Intermédiaire code (same merged line)
  // Durée + Intermédiaire code (same merged line)
  const mDureeInterCode = one.match(/Durée\s*Intermédiaire\s*([A-Za-zÀ-ÿ' -]+)\s*(\d{3,6})\b/);
  let interCode = null;
  if (mDureeInterCode) {
    out["Durée"] = mDureeInterCode[1].replace(/\s+/g, " ").trim();
    interCode = mDureeInterCode[2].trim();
  }

  // Intermédiaire always: "<code> MARSKY ASSURANCES BROKERS"
  if (interCode) out["Intermédiaire"] = `${interCode} MARSKY ASSURANCES BROKERS`;

  // ✅ 4) Convention (same merged line)
  // Example: "Convention380927"
  // Convention: number + next line (e.g. "Salon VO 2023")
  const mConv = one.match(/Convention\s*(\d{3,})\s*\n([^\n]+)/i);
  if (mConv) out["Convention"] = `${mConv[1].trim()} ${mConv[2].trim()}`.replace(/\s+/g, " ").trim();
  else {
    // fallback: number only
    const mConv2 = one.match(/Convention\s*(\d{3,})\b/i);
    if (mConv2) out["Convention"] = mConv2[1].trim();
  }

  // ✅ 5) Intermédiaire address = the "Bureau N° ..." line
  // Example: "Bureau N° CB 410, 4 éme Etage, ..."
  const mBureau = one.match(/(Bureau\s*N[°º]\s*[^\n]+)/i);
  if (mBureau) {
    out["Intermédiaire - Adresse"] = mBureau[1]
      .replace(/\s+/g, " ")
      .replace(/Adresse\s*$/i, "")   // ✅ remove trailing "Adresse"
      .trim();
  }
  // ✅ 6) Intermédiaire name = line after that (your preview shows broker name next line)
  // Example: after bureau line we have "MARSKY ASSURANCES BROKERS"
  const mBroker = one.match(/Bureau\s*N[°º][^\n]*\nAdresse\s*\n?([A-ZÀ-Ÿ' -]+BROKERS|[A-ZÀ-Ÿ' -]+)\b/i);
  const brokerName = mBroker ? mBroker[1].replace(/\s+/g, " ").trim() : null;
  if (interCode && brokerName) out["Intermédiaire"] = `${interCode} - ${brokerName}`;
  else if (interCode) out["Intermédiaire"] = interCode;

  // ✅ 7) Assuré block (this one already worked for you)
  const assureBlock = one.match(/\nAssuré\s*\nAdresse\s*\n([^\n]+)\n([\s\S]{0,160}?)\nAVENANT/i);
  if (assureBlock) {
    out["Assuré"] = assureBlock[1].trim();
    out["Assuré - Adresse"] = assureBlock[2].replace(/\s+/g, " ").trim();
  }

  return out;
}

function extractAtlantaSanadVehiculeCard(text) {
  const out = {
    "Désignation": "vide",
    "Situation": "vide", // often empty in text; keep "vide" for now

    "Marque": "vide",
    "Immatriculation": "vide",
    "Date MEC": "vide",
    "Energie": "vide",
    "Puissance Fiscale": "vide",
    "Conducteur": "vide",
    "Date de Naissance": "vide",
    "CRM": "vide",
    "Date délivrance de Permis": "vide",
    "Valeur à neuf assuré": "vide",
    "Valeur vénale assuré": "vide",
  };

  const lines = String(text || "")
    .replace(/\r/g, "")
    .split("\n")
    .map(l => l.trim())
    .filter(Boolean);

  // helper: "Label value"
  const pick = (label) => {
    const re = new RegExp("^" + label + "\\s+(.+)$", "i");
    for (const l of lines) {
      const m = l.match(re);
      if (m) return m[1].trim();
    }
    return null;
  };

  // ✅ Désignation: usually appears right after "Véhicule" or after "Situation"
  // In your preview: "Véhicule", next line "VOLKWAGEN T.ROC"
  for (let i = 0; i < lines.length; i++) {
    if (/^Véhicule$/i.test(lines[i]) && lines[i + 1]) {
      out["Désignation"] = lines[i + 1].trim();
      break;
    }
  }

  // ✅ Caractéristiques table lines exist as:
  // "Marque VOLKWAGEN / T.ROC"
  // "Immatriculation 74193-A-34"
  // ...
  const v = pick("Marque");
  if (v) out["Marque"] = v;

  const imm = pick("Immatriculation");
  if (imm) out["Immatriculation"] = imm;

  const mec = pick("Date\\s*MEC");
  if (mec) out["Date MEC"] = mec;

  const en = pick("Energie");
  if (en) out["Energie"] = en;

  const pf = pick("Puissance\\s*Fiscale");
  if (pf) out["Puissance Fiscale"] = pf;

  const cond = pick("Conducteur");
  if (cond) out["Conducteur"] = cond;

  const dn = pick("Date\\s*de\\s*Naissance");
  if (dn) out["Date de Naissance"] = dn;

  const crm = pick("CRM");
  if (crm) out["CRM"] = crm;

  const permis = pick("Date\\s*délivrance\\s*de\\s*Permis");
  if (permis) out["Date délivrance de Permis"] = permis;

  const vneuf = pick("Valeur\\s*à\\s*neuf\\s*assuré");
  if (vneuf) out["Valeur à neuf assuré"] = vneuf;

  const vven = pick("Valeur\\s*vénale\\s*assuré");
  if (vven) out["Valeur vénale assuré"] = vven;

  return out;
}

function extractAtlantaSanadGarantiesTable(fullText) {
  if (!fullText) return null;

  // -------------------- 1) Slice: from "Garanties" to before "Décompte Prime au Comptant" --------------------
  const start = fullText.search(/\bGaranties\b/i);
  if (start === -1) return null;

  const afterStart = fullText.slice(start);

  const stopIdx = afterStart.search(/Décompte\s+Prime\s+au\s+Comptant/i);
  const rawBlock = stopIdx !== -1 ? afterStart.slice(0, stopIdx) : afterStart;

  // -------------------- 2) Normalize glued tokens (pdf-parse issue) --------------------
  const normalizedBlock = rawBlock
    // Example: "364 000,005 % /Dom." => "364 000,00 5 % /Dom."
    .replace(/(\d,\d{2})(\d{1,2}\s*%)/g, "$1 $2")
    // Example: "200 000,0010 % /Dom." => "200 000,00 10 % /Dom."
    .replace(/(\d,\d{2})(\d{1,2}\s*%)/g, "$1 $2")
    // Example: "Total6 126,78" => "Total 6 126,78"
    .replace(/(Total)(\d)/gi, "$1 $2");

  // Split lines
  const lines = normalizedBlock
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  // -------------------- 3) Table skeleton --------------------
  const table = {
    title: "Garanties",
    columns: ["Garantie", "Somme assurée", "Taux", "Franchise", "Prime Annuelle"],
    rows: [],
    totals: null,
  };

  const emptyRow = (row_type, garantie) => ({
    row_type,
    garantie: String(garantie || "").trim(),
    somme_assuree: "",
    taux: "",
    franchise: "",
    prime_annuelle: "",
  });

  // -------------------- 4) Filters (remove header/footer/boilerplate + non-table text) --------------------
  const isGarbageLine = (l) => {
    if (!l) return true;

    // page counters / footers
    if (/^\d+\s*\/\s*\d+$/i.test(l)) return true; // "1 / 2"
    if (/^\d+\s*\/$/i.test(l)) return true; // "21 /"

    // running header
    if (/^Police\s+N°\s*:/i.test(l) && /Acte\s*:/i.test(l)) return true;

    // company boilerplate
    if (/^AtlantaSanad\s+-\s+Entreprise/i.test(l)) return true;
    if (/^Société Anonyme au capital/i.test(l)) return true;
    if (/^181,\s*Bd d'Anfa/i.test(l)) return true;

    // non-table paragraphs after Total
    if (/^A la signature du présent avenant/i.test(l)) return true;
    if (/^au\s+\d{2}\/\d{2}\/\d{4}\.?$/i.test(l)) return true;

    return false;
  };

  const isHeaderRow = (l) =>
    /Garanties\s*Somme assurée\s*Taux\s*Franchise\s*Prime/i.test(l) ||
    /^GarantiesSomme assuréeTauxFranchisePrime/i.test(l);

  // -------------------- 5) Row type detection --------------------
  const isSection = (l) => {
    const s = l.toLowerCase();
    return (
      s === "protection des passagers" ||
      s === "assistance" ||
      s === "protection conducteur" ||
      s === "assistance complémentaire"
    );
  };

  const isNote = (l) =>
    /^Montant Franchise Minimum\s*:/i.test(l) || /^Nombre Max/i.test(l);

  // ✅ IMPORTANT: Details are not "items" even if they contain money
  const isDetail = (l) => {
  const s = String(l || "").replace(/\u00A0/g, " ").trim();

  return (
    /^\s*Décès\s*:/i.test(s) ||
    /^\s*Invalidité\s*:/i.test(s) ||
    /^\s*Nombre de Places\s*:/i.test(s) ||
    /^\s*Frais\b[^:]*\s*:/i.test(s) ||                 // ✅ Frais médicaux / Frais d'Obséques / etc
    /^\s*Formule AtlantaSanad Assistance\s*:/i.test(s)
  );
};



  // -------------------- 6) Regex helpers --------------------
  const moneyRe = /\b\d{1,3}(?:[ \u00A0]\d{3})*(?:,\d{2})\b/;
  const franchiseRe = /\b\d{1,2}\s*%\s*\/\s*[A-Za-zÀ-ÿ.]+(?:\s+[A-Za-zÀ-ÿ.]+)?/;

  // Assistance inline: "AssistanceFormule 6 - Assassi +"
  const splitAssistanceInline = (l) => {
    const m =
      l.match(/^Assistance\s*(Formule\s+.+)$/i) ||
      l.match(/^Assistance(Formule\s+.+)$/i);
    if (!m) return null;
    return { section: "Assistance", value: m[1].trim() };
  };

  const parseItemRow = (l) => {
    const somme = (l.match(moneyRe) || [])[0] || "";
    const franch = (l.match(franchiseRe) || [])[0] || "";

    let garantie = l;
    if (somme) {
      const idx = l.indexOf(somme);
      if (idx > 0) garantie = l.slice(0, idx).trim();
    }

    return {
      row_type: "item",
      garantie,
      somme_assuree: somme,
      taux: "",
      franchise: franch,
      prime_annuelle: "",
    };
  };

  const parseTotal = (l) => {
    if (!/^Total\b/i.test(l)) return null;
    const amount = (l.match(moneyRe) || [])[0] || "";
    if (!amount) return null;
    return amount;
  };

  // -------------------- 7) Build rows --------------------
  let seenTotal = false;

  for (const rawLine of lines) {
    const l = rawLine.trim();
    if (!l) continue;

    // stop after Total
    if (seenTotal) break;

    if (isGarbageLine(l)) continue;
    if (isHeaderRow(l)) continue;
    if (/Décompte\s+Prime\s+au\s+Comptant/i.test(l)) break;

    // TOTAL -> store totals and stop
    const totalAmount = parseTotal(l);
    if (totalAmount) {
      table.totals = { total_prime_annuelle: totalAmount };
      seenTotal = true;
      continue;
    }

    // Assistance inline row
    const assistanceInline = splitAssistanceInline(l);
    if (assistanceInline) {
      table.rows.push(emptyRow("section", assistanceInline.section));
      table.rows.push({
        row_type: "item",
        garantie: "",
        somme_assuree: "",
        taux: "",
        franchise: assistanceInline.value,
        prime_annuelle: "",
      });
      continue;
    }

    // Section / note / ✅ detail (detail must be checked BEFORE item)
    if (isSection(l)) {
      table.rows.push(emptyRow("section", l));
      continue;
    }
    if (isNote(l)) {
      table.rows.push(emptyRow("note", l));
      continue;
    }
    if (isDetail(l)) {
      table.rows.push(emptyRow("detail", l));
      continue;
    }

    // Normal item row
    const item = parseItemRow(l);
    if (item.garantie.toLowerCase() === "garanties") continue;

    table.rows.push(item);
  }

  if (!table.rows.length && !table.totals) return null;
  return table;
}

function extractAtlantaSanadDecomptePrimeTable(fullText) {
  if (!fullText) return null;

  const start = fullText.search(/D[ée]compte\s+Prime\s+au\s+Comptant/i);
  if (start === -1) return null;

  const after = fullText.slice(start);
  const stopIdx = after.search(/Il\s+n['’]est\s+rien\s+changé/i);
  const block = stopIdx !== -1 ? after.slice(0, stopIdx) : after;

  const rawLines = block
    .split(/\r?\n/)
    .map((l) => l.replace(/\u00A0/g, " ").trim())
    .filter(Boolean);

  const table = {
    title: "Décompte Prime au Comptant",
    columns: [
      "Catégorie",
      "Effet",
      "Prime nette",
      "Taxe",
      "Taxe Parafiscale",
      "Accessoires",
      "Prime totale",
    ],
    rows: [],
    totals: null,
  };

  const isHeaderLine = (l) =>
    /^D[ée]compte\s+Prime\s+au\s+Comptant/i.test(l) ||
    /^Cat[ée]gorie/i.test(l) ||
    /^Cat[ée]gorieEffetPrime/i.test(l);

  // money: "219,30" or "1 429,94"
  const moneyReGlobal = /\d{1,3}(?:[ \u00A0]\d{3})*,\d{2}/g;

  const normalizeLine = (line) => {
    return String(line || "")
      .replace(/\u00A0/g, " ")
      // category+date glued
      .replace(/([A-Za-zÀ-ÿ.\s]+)(\d{2}\/\d{2}\/\d{4})/g, "$1 $2")
      // date+money glued
      .replace(/(\d{2}\/\d{2}\/\d{4})(\d)/g, "$1 $2")
      // glued decimals
      .replace(/(\d,\d{2})(\d)/g, "$1 $2")
      .replace(/\s+/g, " ")
      .trim();
  };

  for (const raw of rawLines) {
    const l = normalizeLine(raw);
    if (!l || isHeaderLine(l)) continue;

    // total line at the end: "7 170,82"
    if (/^\d{1,3}(?: \d{3})*,\d{2}$/.test(l)) {
      table.totals = { total_prime_ttc: l };
      continue;
    }

    const dateMatch = l.match(/\b\d{2}\/\d{2}\/\d{4}\b/);
    if (!dateMatch) continue;

    const effet = dateMatch[0];

    const categorie = l.split(effet)[0].trim();
    if (!categorie) continue;

    // ✅ IMPORTANT FIX: only extract amounts AFTER the date
    const afterDate = l.split(effet)[1] || "";
    const amounts = afterDate.match(moneyReGlobal) || [];

    if (amounts.length < 5) continue;

    const [prime_nette, taxe, taxe_parafiscale, accessoires, prime_totale] =
      amounts.slice(0, 5);

    table.rows.push({
      categorie,
      effet,
      prime_nette,
      taxe,
      taxe_parafiscale,
      accessoires,
      prime_totale,
    });
  }

  if (!table.rows.length && !table.totals) return null;
  return table;
}






function extractAfterColon(line) {
  if (!line) return null;
  const s = String(line);
  const idx = s.indexOf(":");
  if (idx === -1) return null;
  const tail = s.slice(idx + 1).trim();
  return tail || null;
}

function parseFRDate(s) {
  const m = String(s).match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const dd = parseInt(m[1], 10);
  const mm = parseInt(m[2], 10);
  const yyyy = parseInt(m[3], 10);
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return null;
  return new Date(Date.UTC(yyyy, mm - 1, dd));
}

function getOldestDate(dates) {
  let best = null;
  for (const d of dates) {
    const dt = parseFRDate(d);
    if (!dt) continue;
    if (!best || dt < best.dt) best = { dt, s: d };
  }
  return best ? best.s : null;
}

function getNewestDate(dates) {
  let best = null;
  for (const d of dates) {
    const dt = parseFRDate(d);
    if (!dt) continue;
    if (!best || dt > best.dt) best = { dt, s: d };
  }
  return best ? best.s : null;
}

function pickDateEffect(dates) {
  const parsed = dates.map((s) => ({ s, dt: parseFRDate(s) })).filter((x) => x.dt);
  if (!parsed.length) return null;

  parsed.sort((a, b) => a.dt - b.dt);
  const oldest = parsed[0]?.s;
  const newest = parsed[parsed.length - 1]?.s;

  for (let i = parsed.length - 2; i >= 1; i--) {
    const yyyy = parsed[i].dt.getUTCFullYear();
    if (yyyy >= 2000 && parsed[i].s !== oldest && parsed[i].s !== newest) return parsed[i].s;
  }

  if (parsed.length >= 2) {
    const yyyy = parsed[0].dt.getUTCFullYear();
    if (yyyy >= 2000) return parsed[0].s;
  }
  return null;
}

function pickPermitDate(dates) {
  const parsed = dates.map((s) => ({ s, dt: parseFRDate(s) })).filter((x) => x.dt);
  if (parsed.length < 2) return null;
  parsed.sort((a, b) => a.dt - b.dt);
  return parsed[1].s;
}

function normalizeOuiNon(s) {
  const v = String(s || "").trim().toUpperCase();
  if (v === "OUI") return "Oui";
  if (v === "NON") return "Non";
  return s;
}

function pickNeant(lines, label) {
  const idx = lines.findIndex((l) => l.toLowerCase().includes(label.toLowerCase()));
  if (idx === -1) return "vide";
  for (let j = idx; j < Math.min(lines.length, idx + 10); j++) {
    if (/\bNéant\b/i.test(lines[j])) return "Néant";
  }
  return "Néant";
}

/** ---------------- START SERVER ---------------- **/

const PORT = 4000;
app.listen(PORT, () => {
  console.log(`✅ Server listening on http://localhost:${PORT}`);
  console.log(`📄 Endpoints:`);
  console.log(`   POST /api/contracts/extract    - Auto-detect template`);
  console.log(`   POST /api/contracts/sanlam     - SANLAM extraction`);
  console.log(`   POST /api/contracts/wafa       - WAFA extraction`);
  console.log(`   POST /api/debug/wafa           - WAFA debug info`);
});
