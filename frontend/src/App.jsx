import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import axios from "axios";

/** ---------------- CONFIG ---------------- **/

const INSURERS = {
  sanlam: {
    label: "SANLAM",
    endpoint: "http://localhost:4000/api/contracts/extract",
    defaultLabels:
      "Police N°, Attestation définitive, Solution, CRM, Date d'effet, Echéance du contrat, Echéance de la prime, Durée de contrat, Préavis de résiliation, Assistance en inclusion, Nature, Raison sociale, N° d'identité, Date de naissance, Adresse, Nom et Prénom, Date de délivrance permis, CSP, Usage, Marque et type, Genre, Immatriculation, Date de 1ère MEC, Propriétaire de véhicule, Poids total, Puissance fiscale, Cylindrée, Combustion, Poids total en charge, Nb de places constructeur, Nb de places supplémentaires, Valeur à neuf déclarée, Valeur vénale déclarée, Valeur des glaces déclarée, Valeur équipement audio-vidéo, Valeur d'aménagements professionnels, Mode d'achat, Montant de financement, Marque",
    sections: [
      {
        title: "Contrat",
        labels: [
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
        ],
      },
      {
        title: "Souscripteur",
        labels: ["Nature", "Raison sociale", "N° d'identité", "Date de naissance", "Adresse"],
      },
      {
        title: "Conducteur habituel",
        labels: ["Nom et Prénom", "N° d'identité", "Date de naissance", "Date de délivrance permis", "CSP"],
      },
      {
        title: "Véhicule assuré",
        labels: [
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
        ],
        subSections: [
          {
            title: "Remorque",
            labels: [
              "Marque",
              "Poids total",
              "Valeur à neuf déclarée",
              "Valeur vénale déclarée",
              "Valeur des glaces déclarée",
              "Immatriculation",
            ],
          },
        ],
      },
    ],
  },

  wafa: {
    label: "WAFA",
    endpoint: "http://localhost:4000/api/contracts/wafa",
    defaultLabels:
      "Intermédiaire, Police, Attestation, Date d'effet, Durée, Échéance, Date d'échéance de prime, Expiration, Extension de l'étendue géographique à d'autres Etats, Option de couverture, Usage, Energie, Marque, Immatriculation, Modèle, Puissance, PTC, Remorque, Mise en circulation le, Mutation, Nombre de places, Org. Crédit, Autres assurances couvrant le même risque, Circonstances aggravant les risques, Valeur vénale, Exclusions rachetables, Poste radio, Souscripteur, Identifiant (CIN,ICE,RC...), Ville, Adresse de résidence, Type d'activité, Propriétaire, Date de naissance, Pays de naissance, Pays de résidence, Profession / activité, Conducteur habituel, Sexe, Permis N°, Catégorie, Délivré le, Quittance, Formule, Plafond, Adresse",
    sections: [
      {
        title: "Contrat",
        labels: [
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
          "Formule",
          "Plafond",
          "Quittance",
        ],
      },
      {
        title: "Véhicule",
        labels: [
          "Usage",
          "Marque",
          "Modèle",
          "Energie",
          "Immatriculation",
          "Puissance",
          "Nombre de places",
          "Mise en circulation le",
          "Mutation",
          "Valeur vénale",
          "PTC",
          "Remorque",
          "Poste radio",
        ],
      },
      {
        title: "Souscripteur",
        labels: [
          "Souscripteur",
          "Identifiant (CIN,ICE,RC...)",
          "Ville",
          "Adresse de résidence",
          "Type d'activité",
          "Date de naissance",
          "Profession / activité",
        ],
      },
      {
        title: "Propriétaire",
        labels: [
          "Propriétaire",
          "Identifiant (CIN,ICE,RC...)",
          "Date de naissance",
          "Pays de naissance",
          "Pays de résidence",
          "Profession / activité",
          "Adresse de résidence",
        ],
      },
      {
        title: "Conducteur habituel",
        labels: ["Conducteur habituel", "Date de naissance", "Sexe", "Adresse", "Permis N°", "Catégorie", "Délivré le"],
      },
    ],
  },

  mcma: {
    label: "MCMA",
    endpoint: "http://localhost:4000/api/contracts/extract",
    defaultLabels:
      "N° Sociétaire, N° police, Inscription, Date Inscription, Emission, Effet de la police, ou de l'avenant, Durée, Date d'échéance du contrat et de cotisation, Date d'expiration, Nom et Prénom, CIN ou RC, Adresse, Ville, Date de naissance, N° Permis, Date de délivrance, Immatriculation, Nombre de places, Puissance énergie, Marque /Type, Date 1iére mise en, Poids total en charge, Usage, Cylindrée, CRM, Valeur assurée, Option",
    sections: [{ title: "MCMA Debug", labels: [] }],
  },

  // ✅ ALLIANZ
  allianz: {
    label: "ALLIANZ",
    endpoint: "http://localhost:4000/api/contracts/extract",
    defaultLabels:
      "N° Police, N° Souscripteur, Date/Heure d’effet, N° Attestation, Type de Contrat, Formule d’assistance, Durée, Echéance, Expiration, N° Carte verte, Type Fractionnement, N° Quittance, Nom / Raison Sociale, Adresse, Code, N° CIN/RC, ICE, Noms et prénoms, Catégorie Permis, N° CIN, Date de Naissance, N° Permis, Sexe, Lieu Permis, Date Permis, Noms",
    sections: [
      {
        title: "Police",
        labels: [
          "Police - N° Police",
          "Police - N° Souscripteur",
          "Police - Date/Heure d’effet",
          "Police - N° Attestation",
          "Police - Type de Contrat",
          "Police - Formule d’assistance",
          "Police - Durée",
          "Police - Echéance",
          "Police - Expiration",
          "Police - N° Carte verte",
          "Police - Type Fractionnement",
          "Police - N° Quittance",
        ],
      },
      {
        title: "Intermédiaire",
        labels: ["Intermédiaire - Nom / Raison Sociale", "Intermédiaire - Adresse", "Intermédiaire - Code"],
      },
      {
        title: "Souscripteur*",
        labels: [
          "Souscripteur* - Nom / Raison Sociale",
          "Souscripteur* - Adresse",
          "Souscripteur* - N° CIN/RC",
          "Souscripteur* - ICE",
        ],
      },
      {
        title: "Propriétaire du Véhicule",
        labels: [
          "Propriétaire du Véhicule - Nom / Raison Sociale",
          "Propriétaire du Véhicule - Adresse",
          "Propriétaire du Véhicule - N° CIN/RC",
          "Propriétaire du Véhicule - ICE",
        ],
      },
      {
        title: "Conducteur Habituel",
        labels: [
          "Conducteur Habituel - Noms et prénoms",
          "Conducteur Habituel - Catégorie Permis",
          "Conducteur Habituel - N° CIN",
          "Conducteur Habituel - Date de Naissance",
          "Conducteur Habituel - N° Permis",
          "Conducteur Habituel - Sexe",
          "Conducteur Habituel - Lieu Permis",
          "Conducteur Habituel - Date Permis",
        ],
      },
      { title: "Bénéficiaire", labels: ["Bénéficiaire - Noms"] },

      // ✅ NEW: Détails Véhicules card (keys must match backend)
      {
        title: "Détails Véhicules",
        labels: [
          "Détails Véhicules - Usage",
          "Détails Véhicules - Sous Classe",
          "Détails Véhicules - Marque",
          "Détails Véhicules - Modèle",
          "Détails Véhicules - Mise en circulation",
          "Détails Véhicules - Numéro de châssis",
          "Détails Véhicules - N° Immatriculation Véhicule",
          "Détails Véhicules - Poids Total en Charge",
          "Détails Véhicules - Carburant",
          "Détails Véhicules - Puissance fiscale",
          "Détails Véhicules - Carrosserie",
          "Détails Véhicules - Cylindrée",
          "Détails Véhicules - Nombre de Places",
          "Détails Véhicules - Délégation bancaire",
          "Détails Véhicules - Transport Liquides Inflammables",
          "Détails Véhicules - Poids Remorque",
          "Détails Véhicules - Remorque",
          "Détails Véhicules - Châssis Remorque",
          "Détails Véhicules - N° Immatriculation Remorque",
          "Détails Véhicules - CRM",
        ],
      },
    ],
    },
  atlanta: {
  label: "ATLANTA",
  endpoint: "http://localhost:4000/api/contracts/extract",
  defaultLabels:
    "Intermédiaire, Police, Attestation, Date d'effet, Heure, Durée, Expiration, " +
    "Souscripteur - Nom, Souscripteur - Adresse, Souscripteur - CIN / RC, " +
    "Risque Assuré - Usage, Risque Assuré - Véhicules de Tourisme Véhicule, Risque Assuré - Marque, Risque Assuré - Immatriculation, Risque Assuré - Energie, Risque Assuré - Type, Risque Assuré - MEC, Risque Assuré - Puissance Fiscale, Risque Assuré - Carrosserie, Risque Assuré - Extincteur, Risque Assuré - Remorque, Risque Assuré - Places, Risque Assuré - Valeur à neuf, Risque Assuré - Valeur vénale, Risque Assuré - Org. de Crédit, Risque Assuré - CRM, " +
    "Propriétaire - Nom & Prénom, Propriétaire - Adresse, Propriétaire - Né(e) le, Propriétaire - Délivré le, " +
    "Conducteur - Nom & Prénom, Conducteur - CIN / RC, Conducteur - Permis N, Conducteur - Catégorie",
  sections: [
    {
      title: "Header & Contrat",
      labels: ["Intermédiaire", "Police", "Attestation", "Date d'effet", "Heure", "Durée", "Expiration"],
    },
    {
      title: "Souscripteur",
      labels: ["Souscripteur - Nom", "Souscripteur - Adresse", "Souscripteur - CIN / RC"],
    },
    {
      title: "Risque Assuré",
      labels: [
        "Risque Assuré - Usage",
        "Risque Assuré - Véhicules de Tourisme Véhicule",
        "Risque Assuré - Marque",
        "Risque Assuré - Immatriculation",
        "Risque Assuré - Energie",
        "Risque Assuré - Type",
        "Risque Assuré - MEC",
        "Risque Assuré - Puissance Fiscale",
        "Risque Assuré - Carrosserie",
        "Risque Assuré - Extincteur",
        "Risque Assuré - Remorque",
        "Risque Assuré - Places",
        "Risque Assuré - Valeur à neuf",
        "Risque Assuré - Valeur vénale",
        "Risque Assuré - Org. de Crédit",
        "Risque Assuré - CRM",
      ],
    },
    {
      title: "Propriétaire",
      labels: ["Propriétaire - Nom & Prénom", "Propriétaire - Adresse", "Propriétaire - Né(e) le", "Propriétaire - Délivré le"],
    },
    {
      title: "Conducteur",
      labels: ["Conducteur - Nom & Prénom", "Conducteur - CIN / RC", "Conducteur - Permis N", "Conducteur - Catégorie"],
    },
  ],
},
  atlantasanad: {
  label: "ATLANTA SANAD",
  endpoint: "http://localhost:4000/api/contracts/extract",
  defaultLabels:
    "Police N°, Souscripteur, Souscripteur - Adresse, Effet acte, Durée, Intermédiaire, Convention, Intermédiaire - Adresse, Assuré, Assuré - Adresse",
  sections: [
    {
      title: "Contrat",
      labels: [
        "Police N°",
        "Souscripteur",
        "Souscripteur - Adresse",
        "Effet acte",
        "Durée",
        "Intermédiaire",
        "Convention",
        "Intermédiaire - Adresse",
        "Assuré",
        "Assuré - Adresse",
      ],
    },{
      title: "Véhicule",
      labels: [
        "Désignation",
        "Situation",
        "Marque",
        "Immatriculation",
        "Date MEC",
        "Energie",
        "Puissance Fiscale",
        "Conducteur",
        "Date de Naissance",
        "CRM",
        "Date délivrance de Permis",
        "Valeur à neuf assuré",
        "Valeur vénale assuré",
      ],
    },

  ],
},




    custom: {
    label: "Other / Custom",
    endpoint: "http://localhost:4000/api/contracts/extract",
    defaultLabels: "Intermédiaire, Police, Date d'effet",
    sections: [{ title: "Extracted", labels: [] }],
  },
};

/** ---------------- STYLES ---------------- **/

/** ---------------- STYLES (UPDATED THEME) ---------------- **/
const styles = {
  page: {
    minHeight: "100vh",
    // nicer dark gradient background
    background:
      "radial-gradient(1200px 600px at 20% 0%, rgba(47,125,255,0.20), transparent 55%)," +
      "radial-gradient(900px 500px at 80% 20%, rgba(255,209,102,0.12), transparent 60%)," +
      "linear-gradient(180deg, #070A0F 0%, #0A0F17 55%, #070A0F 100%)",
    color: "#EAF0FF",
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
    padding: "28px",
  },

  container: { maxWidth: 1220, margin: "0 auto" },

  header: { display: "flex", justifyContent: "space-between", alignItems: "end", gap: 16 },
  title: { fontSize: 48, fontWeight: 950, margin: 0, letterSpacing: -1.2, lineHeight: 1.05 },
  subtitle: { opacity: 0.78, marginTop: 8, fontSize: 14 },

  badge: {
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    padding: "7px 12px",
    borderRadius: 999,
    border: "1px solid rgba(255,255,255,0.12)",
    background: "rgba(166, 21, 21, 0.05)",
    boxShadow: "0 10px 30px rgba(0,0,0,0.35)",
    fontSize: 12,
    opacity: 0.95,
  },

  card: {
    background: "linear-gradient(180deg, rgba(16,23,34,0.90), rgba(12,18,28,0.88))",
    border: "1px solid rgba(255,255,255,0.10)",
    borderRadius: 16,
    padding: 16,
    boxShadow: "0 18px 60px rgba(0,0,0,0.45)",
    backdropFilter: "blur(10px)",
  },

  controlsRow: { display: "flex", gap: 12, flexWrap: "wrap", alignItems: "end" },
  field: { display: "grid", gap: 6 },
  label: { fontSize: 12.5, opacity: 0.82 },

  input: {
    background: "rgba(8,12,18,0.75)",
    color: "#EAF0FF",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: 12,
    padding: "11px 12px",
    outline: "none",
    boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.03)",
  },

  select: {
    background: "rgba(8,12,18,0.75)",
    color: "#EAF0FF",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: 12,
    padding: "11px 12px",
    outline: "none",
    minWidth: 200,
  },

  button: {
    background: "linear-gradient(135deg, #2F7DFF 0%, #1F5DFF 45%, #6B5BFF 100%)",
    color: "white",
    border: "1px solid rgba(255,255,255,0.10)",
    borderRadius: 12,
    padding: "11px 14px",
    cursor: "pointer",
    fontWeight: 900,
    letterSpacing: 0.2,
    boxShadow: "0 14px 35px rgba(47,125,255,0.25)",
    transition: "transform 120ms ease, filter 120ms ease",
  },

  buttonDisabled: { opacity: 0.6, cursor: "not-allowed", filter: "grayscale(20%)" },

  error: {
    marginTop: 12,
    padding: 12,
    borderRadius: 14,
    background: "rgba(255, 64, 64, 0.10)",
    border: "1px solid rgba(255, 64, 64, 0.30)",
    color: "#FFB3B3",
  },

  gridCards: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))",
    gap: 14,
    marginTop: 14,
  },

  sectionTitle: { margin: 0, fontSize: 16, fontWeight: 950, letterSpacing: 0.2 },
  sectionSub: { marginTop: 6, opacity: 0.70, fontSize: 12 },

  subSectionTitle: {
    fontSize: 13.5,
    fontWeight: 950,
    margin: "14px 0 6px 0",
    opacity: 0.92,
  },

  tableWrap: { overflowX: "auto", marginTop: 10 },

  table: { width: "100%", borderCollapse: "separate", borderSpacing: 0, marginTop: 10 },

  tr: {
    // softer row separators
    borderTop: "1px solid rgba(255,255,255,0.10)",
  },

  th: {
    textAlign: "left",
    padding: "12px 10px",
    fontSize: 11.5,
    opacity: 0.75,
    fontWeight: 900,
    borderBottom: "1px solid rgba(255,255,255,0.12)",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },

  tdKey: {
    padding: "12px 10px",
    fontSize: 13,
    opacity: 0.92,
    width: "55%",
    borderBottom: "1px solid rgba(255,255,255,0.08)",
  },

  tdVal: {
    padding: "12px 10px",
    fontSize: 13,
    fontWeight: 950,
    color: "#FFD166",
    borderBottom: "1px solid rgba(255,255,255,0.08)",
  },

  tdCell: {
    padding: "12px 10px",
    fontSize: 13,
    verticalAlign: "top",
    borderBottom: "1px solid rgba(255,255,255,0.08)",
  },

  tdCellStrong: {
    padding: "12px 10px",
    fontSize: 13,
    verticalAlign: "top",
    fontWeight: 950,
    color: "#FFD166",
    borderBottom: "1px solid rgba(255,255,255,0.08)",
  },

  mono: {
    background: "rgba(8,12,18,0.70)",
    border: "1px solid rgba(255,255,255,0.10)",
    borderRadius: 14,
    padding: 12,
    maxHeight: 360,
    overflow: "auto",
    whiteSpace: "pre-wrap",
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
    fontSize: 13,
    lineHeight: 1.55,
    marginTop: 10,
    boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.03)",
  },

  toggle: {
    marginTop: 10,
    display: "inline-flex",
    gap: 8,
    alignItems: "center",
    cursor: "pointer",
    userSelect: "none",
    opacity: 0.92,
  },

  /** --- Atlanta Sanad look polish --- **/
  sanadDetailRow: { borderTop: "1px dashed rgba(255,255,255,0.14)" },
  sanadDetailText: {
    fontStyle: "italic",
    color: "rgba(170,205,255,0.95)",
    fontSize: 12.5,
    paddingLeft: 22,
  },

  sanadTotal: {
    marginTop: 10,
    fontWeight: 950,
    fontSize: 16,
    color: "#2F7DFF",
  },

  allFieldsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
    gap: 12,
    marginTop: 12,
  },

  fieldCard: {
    background: "rgba(8,12,18,0.75)",
    border: "1px solid rgba(255,255,255,0.10)",
    borderRadius: 12,
    padding: "10px 12px",
  },

  fieldLabel: { fontSize: 11, opacity: 0.72, marginBottom: 4 },
  fieldValue: { fontSize: 13, fontWeight: 950, color: "#FFD166" },
};


/** ---------------- SMALL HELPERS ---------------- **/

const renderValue = (val) => {
  const v = String(val ?? "").trim();
  if (!v || v === "-" || v.toLowerCase() === "vide") return "—";
  return v;
};

// ✅ Display label nicely (hide "Section - " prefix)
const prettyLabel = (key) => {
  const parts = String(key || "").split(" - ");
  return parts.length > 1 ? parts.slice(1).join(" - ") : key;
};

/** ---------------- TABLES ---------------- **/

function DecomptePrimeTable({ decomptePrime }) {
  if (!decomptePrime?.values) return null;

  const entries = Object.entries(decomptePrime.values);
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={styles.table}>
        <thead>
          <tr>
            <th style={styles.th}>Rubrique</th>
            <th style={styles.th}>Montant</th>
          </tr>
        </thead>
        <tbody>
          {entries.map(([label, value]) => {
            const isTotal = label.toLowerCase().includes("totale");
            return (
              <tr key={label} style={styles.tr}>
                <td style={{ ...styles.tdKey, fontWeight: isTotal ? 900 : 600 }}>{label}</td>
                <td
                  style={{
                    ...styles.tdVal,
                    color: isTotal ? "#2f7dff" : styles.tdVal.color,
                    fontSize: isTotal ? 15 : 13,
                  }}
                >
                  {renderValue(value)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function SanlamGarantiesPrimesTable({ data, title }) {
  if (!data?.rows?.length) return null;

  return (
    <div style={{ ...styles.card, marginTop: 14 }}>
      <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>{title || "Garanties assurées et primes"}</h2>
      <div style={styles.sectionSub}>{data.rows.length} lignes</div>

      <div style={styles.tableWrap}>
        <table style={{ ...styles.table, minWidth: 980 }}>
          <thead>
            <tr>
              <th style={styles.th}>Garantie</th>
              <th style={styles.th}>Plafond</th>
              <th style={styles.th}>Franchise</th>
              <th style={styles.th}>Remorque</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, idx) => (
              <tr key={`${row.garantie}-${idx}`} style={styles.tr}>
                <td style={{ ...styles.tdCell, fontWeight: 900 }}>{renderValue(row.garantie)}</td>
                <td style={{ ...styles.tdCell, whiteSpace: "pre-line" }}>
                  {renderValue(row.plafond).replace(/\s*\|\s*/g, "\n")}
                </td>

                <td style={styles.tdCellStrong}>{renderValue(row.franchise)}</td>
                <td style={styles.tdCell}>{renderValue(row.remorque)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function McmaGarantiesTable({ data }) {
  if (!data?.rows?.length) return null;

  return (
    <div style={{ ...styles.card, marginTop: 14 }}>
      <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>{data.title || "Désignation des risques"}</h2>
      <div style={styles.sectionSub}>{data.rows.length} lignes</div>

      <div style={styles.tableWrap}>
        <table style={{ ...styles.table, minWidth: 980 }}>
          <thead>
            <tr>
              <th style={styles.th}>Désignation</th>
              <th style={styles.th}>Franchises</th>
              <th style={styles.th}>Valeur Remorque</th>
              <th style={styles.th}>Valeur Assurée</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, idx) => (
              <tr key={`${row.designation || "row"}-${idx}`} style={styles.tr}>
                <td style={{ ...styles.tdCell, fontWeight: 900 }}>{renderValue(row.designation)}</td>
                <td style={{ ...styles.tdCellStrong, whiteSpace: "pre-line" }}>
                  {renderValue(row.franchises).replace(/\s*\|\s*/g, "\n")}
                </td>
                <td style={styles.tdCell}>{renderValue(row.valeur_remorque)}</td>
                <td style={{ ...styles.tdCell, whiteSpace: "pre-line" }}>
                  {renderValue(row.valeur_assuree).replace(/\s*\|\s*/g, "\n")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function McmaCotisationsAnnuellesTable({ data }) {
  if (!data?.row) return null;

  return (
    <div style={{ ...styles.card, marginTop: 14 }}>
      <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>{data.title || "Cotisations"}</h2>
      <div style={styles.sectionSub}>Cotisation Nette Annuelle / Cotisation TTC Annuelle</div>

      <div style={styles.tableWrap}>
        <table style={{ ...styles.table, minWidth: 520 }}>
          <thead>
            <tr>
              <th style={styles.th}>Cotisation Nette Annuelle</th>
              <th style={styles.th}>Cotisation TTC Annuelle</th>
            </tr>
          </thead>
          <tbody>
            <tr style={styles.tr}>
              <td style={styles.tdCellStrong}>{renderValue(data.row.cotisation_nette_annuelle)}</td>
              <td style={styles.tdCellStrong}>{renderValue(data.row.cotisation_ttc_annuelle)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

function McmaCotisationAuComptantTable({ data }) {
  if (!data?.values) return null;

  const v = data.values;

  const rows = [
    ["Période", v["Période"]],
    ["Cotisation nette", v["Cotisation nette"]],
    ["Taxes", v["Taxes"]],
    ["Timbres de quittance", v["Timbres de quittance"]],
    ["Contribution NARSA + ACC", v["Contribution NARSA + ACC"]],
    ["Taxe (FSEC)", v["Taxe (FSEC)"]],
    ["Total à payer", v["Total à payer"]],
  ];

  return (
    <div style={{ ...styles.card, marginTop: 14 }}>
      <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>{data.title || "Cotisation au comptant"}</h2>
      <div style={styles.sectionSub}>MCMA</div>

      <div style={styles.tableWrap}>
        <table style={{ ...styles.table, minWidth: 520 }}>
          <thead>
            <tr>
              <th style={styles.th}>Rubrique</th>
              <th style={styles.th}>Montant</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, value]) => {
              const isTotal = String(label).toLowerCase().includes("total");
              return (
                <tr key={label} style={styles.tr}>
                  <td style={{ ...styles.tdKey, fontWeight: isTotal ? 900 : 700 }}>{label}</td>
                  <td
                    style={{
                      ...styles.tdVal,
                      color: isTotal ? "#2f7dff" : styles.tdVal.color,
                      fontSize: isTotal ? 15 : 13,
                    }}
                  >
                    {renderValue(value)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function McmaPersonnesTransporteesTable({ data }) {
  if (!data?.row) return null;

  return (
    <div style={{ ...styles.card, marginTop: 14 }}>
      <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>{data.title || "Personnes Transportées"}</h2>
      <div style={styles.sectionSub}>Capitaux</div>

      <div style={styles.tableWrap}>
        <table style={{ ...styles.table, minWidth: 700 }}>
          <thead>
            <tr>
              <th style={styles.th}>Capital Décès</th>
              <th style={styles.th}>Capital Invalidité</th>
              <th style={styles.th}>Frais Médicaux</th>
            </tr>
          </thead>
          <tbody>
            <tr style={styles.tr}>
              <td style={styles.tdCellStrong}>{renderValue(data.row.capital_deces)}</td>
              <td style={styles.tdCellStrong}>{renderValue(data.row.capital_invalidite)}</td>
              <td style={styles.tdCellStrong}>{renderValue(data.row.frais_medicaux)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** ---------------- WAFA TABLE COMPONENTS (unchanged) ---------------- **/

function WafaGarantiesTable({ data }) {
  if (!data?.rows?.length) return null;

  return (
    <div style={{ ...styles.card, marginTop: 14 }}>
      <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>{data.title || "GARANTIES"}</h2>
      <div style={styles.sectionSub}>Table garanties (filtrée)</div>

      <div style={styles.tableWrap}>
        <table style={{ ...styles.table, minWidth: 980 }}>
          <thead>
            <tr>
              <th style={styles.th}>Garantie</th>
              <th style={styles.th}>Valeur véhicule</th>
              <th style={styles.th}>Valeur remorque</th>
              <th style={styles.th}>Franchise (taux)</th>
              <th style={styles.th}>Franchise (minimum)</th>
              <th style={styles.th}>Prime annuelle</th>
              <th style={styles.th}>Prime au comptant</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, idx) => (
              <tr key={`${row.garantie}-${idx}`} style={styles.tr}>
                <td style={{ ...styles.tdCell, fontWeight: 900 }}>{renderValue(row.garantie)}</td>
                <td style={styles.tdCell}>{renderValue(row.valeur_vehicule)}</td>
                <td style={styles.tdCell}>{renderValue(row.valeur_remorque)}</td>
                <td style={styles.tdCellStrong}>{renderValue(row.franchise_taux)}</td>
                <td style={styles.tdCellStrong}>{renderValue(row.franchise_minimum)}</td>
                <td style={styles.tdCell}>{renderValue(row.prime_annuelle)}</td>
                <td style={styles.tdCell}>{renderValue(row.prime_comptant)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function WafaGarantiesPersonnesTable({ data }) {
  if (!data?.rows?.length) return null;

  return (
    <div style={{ ...styles.card, marginTop: 14 }}>
      <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>{data.title || "GARANTIES DE PERSONNES"}</h2>
      <div style={styles.sectionSub}>Table garanties de personnes</div>

      <div style={styles.tableWrap}>
        <table style={{ ...styles.table, minWidth: 980 }}>
          <thead>
            <tr>
              <th style={styles.th}>Garantie</th>
              <th style={styles.th}>Décès</th>
              <th style={styles.th}>Invalidité</th>
              <th style={styles.th}>Hospitalisation</th>
              <th style={styles.th}>Fr. médicaux</th>
              <th style={styles.th}>Fr. rapatriement</th>
              <th style={styles.th}>Aménag. dom.</th>
              <th style={styles.th}>Prime au comptant</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, idx) => (
              <tr key={`${row.garantie}-${idx}`} style={styles.tr}>
                <td style={{ ...styles.tdCell, fontWeight: 900 }}>{renderValue(row.garantie)}</td>
                <td style={styles.tdCellStrong}>{renderValue(row.deces)}</td>
                <td style={styles.tdCellStrong}>{renderValue(row.invalidite)}</td>
                <td style={styles.tdCellStrong}>{renderValue(row.hospitalisation)}</td>
                <td style={styles.tdCellStrong}>{renderValue(row.fr_medicaux)}</td>
                <td style={styles.tdCellStrong}>{renderValue(row.fr_rapatriement)}</td>
                <td style={styles.tdCellStrong}>{renderValue(row.amenag_dom)}</td>
                <td style={styles.tdCell}>{renderValue(row.prime_au_comptant)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function WafaEvenementsCatastrophiquesTable({ data }) {
  if (!data?.rows?.length) return null;

  return (
    <div style={{ ...styles.card, marginTop: 14 }}>
      <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>
        {data.title || "GARANTIE EVENEMENTS CATASTROPHIQUES"}
      </h2>
      <div style={styles.sectionSub}>Table événements catastrophiques</div>

      <div style={styles.tableWrap}>
        <table style={{ ...styles.table, minWidth: 980 }}>
          <thead>
            <tr>
              <th style={styles.th}>Bloc</th>
              <th style={styles.th}>Valeur vénale Max</th>
              <th style={styles.th}>Franchise (taux)</th>
              <th style={styles.th}>Franchise (minimum)</th>
              <th style={styles.th}>Types</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, idx) => (
              <tr key={`${row.bloc}-${idx}`} style={styles.tr}>
                <td style={{ ...styles.tdCell, fontWeight: 900 }}>{renderValue(row.bloc)}</td>
                <td style={styles.tdCell}>{renderValue(row.valeur_venale_max)}</td>
                <td style={styles.tdCellStrong}>{renderValue(row.franchise_taux)}</td>
                <td style={styles.tdCellStrong}>{renderValue(row.franchise_minimum)}</td>
                <td style={styles.tdCell}>
                  {Array.isArray(row.types) ? row.types.map(renderValue).join(", ") : renderValue(row.types)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function WafaAllFieldsView({ extracted }) {
  if (!extracted || Object.keys(extracted).length === 0) return null;

  return (
    <div style={{ ...styles.card, marginTop: 14 }}>
      <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>Tous les champs WAFA</h2>
      <div style={styles.sectionSub}>{Object.keys(extracted).length} champs extraits</div>

      <div style={styles.allFieldsGrid}>
        {Object.entries(extracted).map(([key, value]) => (
          <div key={key} style={styles.fieldCard}>
            <div style={styles.fieldLabel}>{key}</div>
            <div style={styles.fieldValue}>{renderValue(value)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function WafaPrimeRecapTable({ data }) {
  if (!data?.rows?.length) return null;

  return (
    <div style={{ ...styles.card, marginTop: 14 }}>
      <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>
        {data.title || "TABLEAU PRIME"}
      </h2>
      <div style={styles.sectionSub}>{data.rows.length} lignes</div>

      <div style={styles.tableWrap}>
        <table style={{ ...styles.table, minWidth: 980 }}>
          <thead>
            <tr>
              <th style={styles.th}>GARANTIES</th>
              <th style={styles.th}>PRIME NETTE</th>
              <th style={styles.th}>TAXES</th>
              <th style={styles.th}>ACCESS COMPANIE</th>
              <th style={styles.th}>ACCESS INTERMEDIAIRE</th>
              <th style={styles.th}>TIMBRE</th>
              <th style={styles.th}>CNPAC</th>
              <th style={styles.th}>PRIME TTC</th>
            </tr>
          </thead>

          <tbody>
            {data.rows.map((row, idx) => (
              <tr key={idx} style={styles.tr}>
                <td style={{ ...styles.tdCell, fontWeight: 900 }}>
                  {renderValue(row.garantie)}
                </td>
                <td style={styles.tdCellStrong}>{renderValue(row.prime_nette)}</td>
                <td style={styles.tdCellStrong}>{renderValue(row.taxes)}</td>
                <td style={styles.tdCellStrong}>{renderValue(row.access_companie)}</td>
                <td style={styles.tdCellStrong}>{renderValue(row.access_intermediaire)}</td>
                <td style={styles.tdCellStrong}>{renderValue(row.timbre)}</td>
                <td style={styles.tdCellStrong}>{renderValue(row.cnpac)}</td>
                <td style={styles.tdCellStrong}>{renderValue(row.prime_ttc)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data.totals && (
        <div style={{ marginTop: 10, fontSize: 13, opacity: 0.9 }}>
          <div><strong>Total prime HT:</strong> {renderValue(data.totals.total_prime_ht)}</div>
          <div><strong>Taxe parafiscale:</strong> {renderValue(data.totals.taxe_parafiscale)}</div>
          <div><strong>Total à payer:</strong> {renderValue(data.totals.total_a_payer)}</div>
        </div>
      )}
    </div>
  );
}


function AllianzGarantiesChoisiesTable({ data }) {
  if (!data?.rows?.length) return null;

  return (
    <div style={{ ...styles.card, marginTop: 14 }}>
      <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>
        {data.title || "Garanties Choisies"}
      </h2>

      <div style={styles.sectionSub}>{data.rows.length} garanties</div>

      <div style={styles.tableWrap}>
        <table style={{ ...styles.table, minWidth: 900 }}>
          <thead>
            <tr>
              <th style={styles.th}>Garantie</th>
              <th style={styles.th}>Plafond</th>
              <th style={styles.th}>Franchise</th>
              <th style={styles.th}>Prime Annuelle</th>
              <th style={styles.th}>Prime Comptant</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, idx) => (
              <tr key={idx}>
                <td style={{ ...styles.tdCell, fontWeight: 900 }}>
                  {renderValue(row.garantie)}
                </td>
                <td style={styles.tdCell}>{renderValue(row.plafond)}</td>
                <td style={styles.tdCell}>{renderValue(row.franchise)}</td>
                <td style={styles.tdCellStrong}>{renderValue(row.prime_annuelle)}</td>
                <td style={styles.tdCellStrong}>{renderValue(row.prime_comptant)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data.notes && (
        <div style={{ marginTop: 10, fontSize: 12 }}>
          {Object.entries(data.notes).map(([k, v]) => (
            <div key={k}>
              <strong>{k}.</strong> {v}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AllianzIndPtaPcTable({ data }) {
  if (!data?.rows?.length) return null;

  return (
    <div style={{ ...styles.card, marginTop: 14 }}>
      <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>
        {data.title || "IND / PTA / PC"}
      </h2>

      <div style={styles.tableWrap}>
        <table style={{ ...styles.table, minWidth: 900 }}>
          <thead>
            <tr>
              <th style={styles.th}>GARANTIES</th>
              <th style={styles.th}>Décès (voir C.G)</th>
              <th style={styles.th}>Infirmité Permanente</th>
              <th style={styles.th}>Frais Médicaux</th>
              <th style={styles.th}>Prime Nette</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((r, idx) => (
              <tr key={idx}>
                <td style={{ ...styles.tdCell, fontWeight: 900 }}>{renderValue(r.garantie)}</td>
                <td style={styles.tdCell}>{renderValue(r.deces)}</td>
                <td style={styles.tdCell}>{renderValue(r.infirmite)}</td>
                <td style={styles.tdCell}>{renderValue(r.frais_medicaux)}</td>
                <td style={styles.tdCellStrong}>{renderValue(r.prime_nette)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AllianzQuittanceTable({ data }) {
  if (!data?.rows?.length) return null;

  return (
    <div style={{ ...styles.card, marginTop: 14 }}>
      <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>
        {data.title || "N°QUITTANCE"} : {renderValue(data.quittance)}{" "}
        <span style={{ opacity: 0.7, fontWeight: 700 }}>
          — Prime totale TTC : {renderValue(data.prime_totale_ttc)}
        </span>
      </h2>

      <div style={styles.tableWrap}>
        <table style={{ ...styles.table, minWidth: 900 }}>
          <thead>
            <tr>
              {(data.headers || []).map((h, i) => (
                <th key={i} style={styles.th}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {data.rows.map((r, i) => (
              <tr key={i} style={styles.tr}>
                <td style={{ ...styles.tdCell, fontWeight: 900 }}>{renderValue(r.branche)}</td>
                <td style={styles.tdCell}>{renderValue(r.prime_nette)}</td>
                <td style={styles.tdCell}>{renderValue(r.taxes)}</td>
                <td style={styles.tdCell}>{renderValue(r.taxe_fsec)}</td>
                <td style={styles.tdCell}>{renderValue(r.cnpac_accessoires)}</td>
                <td style={styles.tdCellStrong}>{renderValue(r.prime_ttc)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AtlantaGarantiesVehiculeTable({ data }) {
  if (!data?.rows?.length) return null;

  return (
    <div style={{ ...styles.card, marginTop: 14 }}>
      <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>
        {data.title || "Garanties du Véhicule"}
      </h2>
      <div style={styles.sectionSub}>{data.rows.length} lignes</div>

      <div style={styles.tableWrap}>
        <table style={{ ...styles.table, minWidth: 900 }}>
          <thead>
            <tr>
              <th style={styles.th}>Garantie</th>
              <th style={styles.th}>Valeur Assurée</th>
              <th style={styles.th}>Franchise</th>
              <th style={styles.th}>Prime Nette Annuelle</th>
            </tr>
          </thead>

          <tbody>
            {data.rows.map((r, idx) => (
              <tr key={idx} style={styles.tr}>
                <td style={{ ...styles.tdCell, fontWeight: 900 }}>
                  {renderValue(r.garantie)}
                </td>
                <td style={styles.tdCell}>{renderValue(r.valeur_assuree)}</td>
                <td style={styles.tdCellStrong}>{renderValue(r.franchise)}</td>
                <td style={styles.tdCellStrong}>
                  {renderValue(r.prime_nette_annuelle)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AtlantaGarantiesPersonnesTable({ data }) {
  if (!data?.rows?.length) return null;

  return (
    <div style={{ ...styles.card, marginTop: 14 }}>
      <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>
        {data.title || "Garanties des Personnes"}
      </h2>
      <div style={styles.sectionSub}>{data.rows.length} lignes</div>

      <div style={styles.tableWrap}>
        <table style={{ ...styles.table, minWidth: 980 }}>
          <thead>
            <tr>
              <th style={styles.th}>Protection</th>
              <th style={styles.th}>Décès</th>
              <th style={styles.th}>Invalidité</th>
              <th style={styles.th}>Frais Médicaux</th>
              <th style={styles.th}>Frais hospitalis.</th>
              <th style={styles.th}>Frais Funéraires</th>
              <th style={styles.th}>Frais chirurgie réparatrice</th>
            </tr>
          </thead>

          <tbody>
            {data.rows.map((r, idx) => (
              <tr key={idx} style={styles.tr}>
                <td style={{ ...styles.tdCell, fontWeight: 900 }}>
                  {renderValue(r.protection)}
                </td>
                <td style={styles.tdCellStrong}>{renderValue(r.deces)}</td>
                <td style={styles.tdCellStrong}>{renderValue(r.invalidite)}</td>
                <td style={styles.tdCellStrong}>{renderValue(r.frais_medicaux)}</td>
                <td style={styles.tdCellStrong}>{renderValue(r.frais_hospitalis)}</td>
                <td style={styles.tdCellStrong}>{renderValue(r.frais_funeraire)}</td>
                <td style={styles.tdCellStrong}>{renderValue(r.frais_chirurgie)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AtlantaQuittanceTable({ data }) {
  if (!data?.rows?.length) return null;

  return (
    <div style={{ ...styles.card, marginTop: 14 }}>
      <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>
        {data.title || "Quittance de Prime Automobile"}
        <span style={{ opacity: 0.7, fontWeight: 700 }}>
          {" "}— Total à payer : {renderValue(data.total_a_payer)}
        </span>
      </h2>

      <div style={styles.sectionSub}>{data.rows.length} lignes</div>

      <div style={styles.tableWrap}>
        <table style={{ ...styles.table, minWidth: 980 }}>
          <thead>
            <tr>
              <th style={styles.th}>Quittance N°</th>
              <th style={styles.th}>Catégorie</th>
              <th style={styles.th}>Prime Nette</th>
              <th style={styles.th}>Taxe</th>
              <th style={styles.th}>Taxe Parafiscale</th>
              <th style={styles.th}>Accessoires</th>
              <th style={styles.th}>CNPAC</th>
              <th style={styles.th}>Prime Totale</th>
            </tr>
          </thead>

          <tbody>
            {data.rows.map((r, idx) => (
              <tr key={idx} style={styles.tr}>
                <td style={{ ...styles.tdCell, fontWeight: 900 }}>{renderValue(r.quittance_no)}</td>
                <td style={styles.tdCell}>{renderValue(r.categorie)}</td>
                <td style={styles.tdCellStrong}>{renderValue(r.prime_nette)}</td>
                <td style={styles.tdCellStrong}>{renderValue(r.taxe)}</td>
                <td style={styles.tdCellStrong}>{renderValue(r.taxe_parafiscale)}</td>
                <td style={styles.tdCellStrong}>{renderValue(r.accessoires)}</td>
                <td style={styles.tdCellStrong}>{renderValue(r.cnpac)}</td>
                <td style={styles.tdCellStrong}>{renderValue(r.prime_totale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AtlantaPeriodeGarantieTable({ data }) {
  if (!data?.rows?.length) return null;

  return (
    <div style={{ ...styles.card, marginTop: 14 }}>
      <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>
        {data.title || "Période de Garantie"}
      </h2>

      <div style={styles.tableWrap}>
        <table style={{ ...styles.table, minWidth: 700 }}>
          <thead>
            <tr>
              <th style={styles.th}> </th>
              <th style={styles.th}>Jour</th>
              <th style={styles.th}>Mois</th>
              <th style={styles.th}>Année</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((r, idx) => (
              <tr key={idx} style={styles.tr}>
                <td style={{ ...styles.tdCell, fontWeight: 900 }}>
                  {renderValue(r.periode)}
                </td>
                <td style={styles.tdCellStrong}>{renderValue(r.jour)}</td>
                <td style={styles.tdCellStrong}>{renderValue(r.mois)}</td>
                <td style={styles.tdCellStrong}>{renderValue(r.annee)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AtlantaSanadGarantiesTable({ data }) {
  if (!data?.rows?.length) return null;

  const cols = data.columns?.length
    ? data.columns
    : ["Garantie", "Somme assurée", "Taux", "Franchise", "Prime Annuelle"];

  return (
    <div style={{ ...styles.card, marginTop: 14 }}>
      <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>
        {data.title || "Garanties"}
      </h2>
      <div style={styles.sectionSub}>Table garanties</div>

      <div style={styles.tableWrap}>
        <table style={{ ...styles.table, minWidth: 980 }}>
          <thead>
            <tr>
              {cols.map((c) => (
                <th key={c} style={styles.th}>{c}</th>
              ))}
            </tr>
          </thead>

          <tbody>
            {data.rows.map((row, idx) => {
              const type = row.row_type;

              // ✅ rows that should be a single text line (like the PDF)
              if (type === "section" || type === "note" || type === "detail") {
                const base = {
                  ...styles.tdCell,
                  fontWeight: type === "section" ? 900 : 700,
                  opacity: type === "section" ? 1 : 0.9,
                };

                // detail = italic + color + dashed line
                if (type === "detail") {
                  return (
                    <tr key={`g-${idx}`} style={{ ...styles.tr, ...styles.sanadDetailRow }}>
                      <td style={{ ...base, ...styles.sanadDetailText }} colSpan={5}>
                        {renderValue(row.garantie)}
                      </td>
                    </tr>
                  );
                }

                return (
                  <tr key={`g-${idx}`} style={styles.tr}>
                    <td style={base} colSpan={5}>
                      {renderValue(row.garantie)}
                    </td>
                  </tr>
                );
              }


              // ✅ normal item row (5 columns)
              return (
                <tr key={`g-${idx}`} style={styles.tr}>
                  <td style={{ ...styles.tdCell, fontWeight: 900 }}>
                    {renderValue(row.garantie)}
                  </td>
                  <td style={styles.tdCell}>{renderValue(row.somme_assuree)}</td>
                  <td style={styles.tdCell}>{renderValue(row.taux)}</td>
                  <td style={styles.tdCellStrong}>{renderValue(row.franchise)}</td>
                  <td style={styles.tdCell}>{renderValue(row.prime_annuelle)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ✅ Total */}
      {data?.totals?.total_prime_annuelle && (
        <div style={styles.sanadTotal}>
          Total: {renderValue(data.totals.total_prime_annuelle)}
        </div>
      )}
    </div>
  );
}

function AtlantaSanadDecomptePrimeTable({ data }) {
  if (!data || !Array.isArray(data.rows) || data.rows.length === 0) return null;

  const cols = data.columns || [
    "Catégorie",
    "Effet",
    "Prime nette",
    "Taxe",
    "Taxe Parafiscale",
    "Accessoires",
    "Prime totale",
  ];

  const cellBase = {
    padding: "12px 14px",
    borderBottom: "1px solid rgba(255,255,255,0.08)", // ✅ line between rows
    verticalAlign: "top",
    fontSize: 14,
  };

  const headCell = {
    ...cellBase,
    fontWeight: 800,
    opacity: 0.8,
    fontSize: 13,
    textTransform: "none",
  };

  const tdRight = { ...cellBase, textAlign: "right", fontVariantNumeric: "tabular-nums" };
  const tdLeft = { ...cellBase, textAlign: "left" };

  const totalRowStyle = {
    background: "rgba(255, 215, 0, 0.06)", // ✅ total background
  };

  const totalCellStyle = {
    ...tdRight,
    fontWeight: 900,
    fontSize: 16,
    color: "#FFD166", // ✅ total color
    borderBottom: "none",
  };

  return (
    <div style={{ ...styles.card, marginTop: 14 }}>
      <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>
        {data.title || "Décompte Prime au Comptant"}
      </h2>

      <div style={{ overflowX: "auto", marginTop: 10 }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th style={headCell}>{cols[0]}</th>
              <th style={headCell}>{cols[1]}</th>
              <th style={{ ...headCell, textAlign: "right" }}>{cols[2]}</th>
              <th style={{ ...headCell, textAlign: "right" }}>{cols[3]}</th>
              <th style={{ ...headCell, textAlign: "right" }}>{cols[4]}</th>
              <th style={{ ...headCell, textAlign: "right" }}>{cols[5]}</th>
              <th style={{ ...headCell, textAlign: "right" }}>{cols[6]}</th>
            </tr>
          </thead>

          <tbody>
            {data.rows.map((r, idx) => (
              <tr key={idx}>
                <td style={{ ...tdLeft, fontWeight: 700 }}>{renderValue(r.categorie)}</td>
                <td style={tdLeft}>{renderValue(r.effet)}</td>
                <td style={tdRight}>{renderValue(r.prime_nette)}</td>
                <td style={tdRight}>{renderValue(r.taxe)}</td>
                <td style={tdRight}>{renderValue(r.taxe_parafiscale)}</td>
                <td style={tdRight}>{renderValue(r.accessoires)}</td>
                <td style={tdRight}>{renderValue(r.prime_totale)}</td>
              </tr>
            ))}

            {data.totals?.total_prime_ttc && (
              <tr style={totalRowStyle}>
                <td style={{ ...cellBase, borderBottom: "none" }} colSpan={6}>
                  <span style={{ opacity: 0.85, fontWeight: 800 }}>Total prime TTC</span>
                </td>
                <td style={totalCellStyle}>{renderValue(data.totals.total_prime_ttc)}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}





/** ---------------- APP ---------------- **/

export default function App() {
  const [file, setFile] = useState(null);
  const [insurerKey, setInsurerKey] = useState("sanlam");
  const [labels, setLabels] = useState(INSURERS.sanlam.defaultLabels);

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [showRaw, setShowRaw] = useState(false);
  const [showAllFields, setShowAllFields] = useState(false);


  const abortRef = useRef(null);

  const endpoint = INSURERS[insurerKey].endpoint;
  const sections = INSURERS[insurerKey].sections;

  useEffect(() => {
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, []);

  const handleChangeInsurer = useCallback((e) => {
    const key = e.target.value;
    setInsurerKey(key);
    setLabels(INSURERS[key].defaultLabels);
    setResult(null);
    setError("");
    setFile(null);
    setShowRaw(false);
    setShowAllFields(false);
  }, []);

  const handleFileChange = useCallback((e) => {
    setFile(e.target.files[0] || null);
    setResult(null);
    setError("");
  }, []);

  const handleUpload = useCallback(async () => {
    if (!file) {
      setError("Please select a PDF first");
      return;
    }

    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("labels", labels);

      // ✅ add this
      formData.append("template", insurerKey);
     

      console.log("UPLOAD TEMPLATE:", insurerKey);
      console.log("PDF:", file?.name);



      const res = await axios.post(endpoint, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        signal: controller.signal,
        timeout: 120000,
      });

      setResult(res.data);
    } catch (err) {
      if (axios.isCancel?.(err) || err?.code === "ERR_CANCELED") return;
      console.error(err);
      setError(err?.response?.data?.error || "Upload or extract failed (check backend + endpoint).");
      setResult(err?.response?.data || null);
    } finally {
      setLoading(false);
    }
  }, [file, labels, endpoint, insurerKey]);


  const extracted = useMemo(() => result?.extracted || result?.data || null, [result]);
  const decomptePrime = useMemo(() => result?.decompte_prime || null, [result]);

  const wafaGarantiesTable = useMemo(() => result?.garanties_table || null, [result]);
  const wafaPersonnesTable = useMemo(() => result?.personnes_table || null, [result]);
  const wafaEvenements = useMemo(() => result?.evenements_catastrophiques_table || null, [result]);
  const primeRecapTable = useMemo(() => result?.prime_recap_table || null, [result]);


  const allianzIndPtaPcTable = useMemo(() => result?.personnes_table || null, [result]);


  const mcmaGarantiesTable = useMemo(() => result?.garanties_table || null, [result]);
  const cotisationComptantTable = useMemo(() => result?.cotisation_comptant_table || null, [result]);

  const personnesTransporteesTable = useMemo(() => result?.personnes_transportees_table || null, [result]);

  const sanlamGarantiesPrimes = useMemo(() => result?.garanties_primes_table || null, [result]);
  const sanlamMainGaranties = useMemo(() => sanlamGarantiesPrimes?.main || null, [sanlamGarantiesPrimes]);
  const sanlamAnnexGaranties = useMemo(() => sanlamGarantiesPrimes?.annex || null, [sanlamGarantiesPrimes]);
  const sanlamGarantiesTotal = useMemo(() => sanlamGarantiesPrimes?.total || null, [sanlamGarantiesPrimes]);

  const allKeys = useMemo(() => (extracted ? Object.keys(extracted) : []), [extracted]);

  const allianzGarantiesChoisies = useMemo(
    () => result?.garanties_choisies_table || null,
    [result]
  );

  const atlantaGarantiesVehiculeTable = useMemo(
    () => result?.garanties_table || result?.garantiesVehiculeTable || null,
    [result]
  );

  const atlantaPersonnesTable = useMemo(() => result?.personnes_table || null, [result]);
  const atlantaQuittanceTable = useMemo(() => result?.quittance_table || null, [result]);

  const atlantaPeriodeGarantieTable = useMemo(
    () => result?.periode_garantie_table || null,
    [result]
  );

  const atlantasanadGarantiesTable = useMemo(() => result?.garanties_table || null, [result]);






  const indTable = useMemo(() => result?.personnes_table, [result]);
  const quittanceTable = useMemo(() => result?.quittance_table, [result]);

  const rawJson = useMemo(() => {
    if (!showRaw || !result) return "";
    try {
      return JSON.stringify(result, null, 2);
    } catch {
      return "";
    }
  }, [showRaw, result]);

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <div style={styles.header}>
          <div>
            <h1 style={styles.title}>PDF Contract Extractor</h1>
            <div style={styles.subtitle}>Extract fields & tables from insurance PDFs.</div>
          </div>
          <div style={styles.badge}>
            <span>Template:</span>
            <strong>{INSURERS[insurerKey].label}</strong>
          </div>
        </div>

        {/* Controls */}
        <div style={{ ...styles.card, marginTop: 14 }}>
          <div style={styles.controlsRow}>
            <div style={styles.field}>
              <div style={styles.label}>Select assurance</div>
              <select value={insurerKey} onChange={handleChangeInsurer} style={styles.select}>
                {Object.entries(INSURERS).map(([key, cfg]) => (
                  <option key={key} value={key}>
                    {cfg.label}
                  </option>
                ))}
              </select>
            </div>

            <div style={styles.field}>
              <div style={styles.label}>Choose PDF</div>
              <input type="file" accept="application/pdf" onChange={handleFileChange} style={styles.input} />
            </div>

            

            <button
              onClick={handleUpload}
              disabled={loading || !file}
              style={{ ...styles.button, ...(loading || !file ? styles.buttonDisabled : {}) }}
            >
              {loading ? "Extracting..." : "Upload & Extract"}
            </button>
          </div>

          <div style={{ marginTop: 14 }}>
            <div style={styles.label}>Labels to extract (comma-separated)</div>
            <textarea
              value={labels}
              onChange={(e) => setLabels(e.target.value)}
              rows={3}
              style={{ ...styles.input, width: "100%", resize: "vertical" }}
            />
          </div>

          {error && <div style={styles.error}>{error}</div>}

          {extracted && (
            <div style={{ display: "flex", gap: 16, marginTop: 10 }}>
              <label style={styles.toggle}>
                <input type="checkbox" checked={showRaw} onChange={(e) => setShowRaw(e.target.checked)} />
                Show raw JSON (debug)
              </label>

              {insurerKey === "wafa" && (
                <label style={styles.toggle}>
                  <input type="checkbox" checked={showAllFields} onChange={(e) => setShowAllFields(e.target.checked)} />
                  Show all fields view
                </label>
              )}
            </div>
          )}
        </div>

        {/* WAFA TABLES */}
        {insurerKey === "wafa" && extracted && showAllFields && <WafaAllFieldsView extracted={extracted} />}
        {insurerKey === "wafa" && wafaGarantiesTable?.rows?.length > 0 && <WafaGarantiesTable data={wafaGarantiesTable} />}
        {insurerKey === "wafa" && wafaPersonnesTable?.rows?.length > 0 && <WafaGarantiesPersonnesTable data={wafaPersonnesTable} />}
        {insurerKey === "wafa" && wafaEvenements?.rows?.length > 0 && <WafaEvenementsCatastrophiquesTable data={wafaEvenements} />}
        {insurerKey === "wafa" && primeRecapTable?.rows?.length > 0 && (
          <WafaPrimeRecapTable data={primeRecapTable} />
        )}
       

        {/* Cards */}
        {extracted && !showAllFields && (
          <div style={styles.gridCards}>
            {sections.map((section) => {
              const labelsInSection = section.labels?.length ? section.labels : allKeys;
              const rows = labelsInSection.map((k) => ({ key: k, val: extracted?.[k] })).filter((r) => r.key);

              return (
                <div key={section.title} style={styles.card}>
                  <h2 style={styles.sectionTitle}>{section.title}</h2>
                  <div style={styles.sectionSub}>{rows.length} champs</div>

                  <table style={styles.table}>
                    <thead>
                      <tr>
                        <th style={styles.th}>Label</th>
                        <th style={styles.th}>Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.key} style={styles.tr}>
                          {/* ✅ show pretty label, but still lookup by full key */}
                          <td style={styles.tdKey}>{prettyLabel(r.key)}</td>
                          <td style={styles.tdVal}>{renderValue(r.val)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {Array.isArray(section.subSections) &&
                    section.subSections.map((sub) => {
                      const subRows = sub.labels.map((k) => ({ key: k, val: extracted?.[k] }));
                      return (
                        <div key={sub.title}>
                          <h3 style={styles.subSectionTitle}>{sub.title}</h3>
                          <table style={styles.table}>
                            <tbody>
                              {subRows.map((r) => (
                                <tr key={`${sub.title}-${r.key}`} style={styles.tr}>
                                  <td style={styles.tdKey}>{prettyLabel(r.key)}</td>
                                  <td style={styles.tdVal}>{renderValue(r.val)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      );
                    })}
                </div>
              );
            })}
          </div>
        )}

        {insurerKey === "atlantasanad" && atlantasanadGarantiesTable?.rows?.length > 0 && (
          <AtlantaSanadGarantiesTable data={atlantasanadGarantiesTable} />
        )}

        {insurerKey === "atlantasanad" && decomptePrime?.rows?.length > 0 && (
          <AtlantaSanadDecomptePrimeTable data={decomptePrime} />
        )}



        {/* ✅ ALLIANZ – Garanties Choisies (UNDER Détails Véhicules) */}
        {insurerKey === "allianz" &&
          allianzGarantiesChoisies?.rows?.length > 0 && (
            <AllianzGarantiesChoisiesTable data={allianzGarantiesChoisies} />
        )}

        {insurerKey === "allianz" && allianzIndPtaPcTable?.rows?.length > 0 && (
          <AllianzIndPtaPcTable data={allianzIndPtaPcTable} />
        )}

        {insurerKey === "allianz" && quittanceTable?.rows?.length > 0 && (
          <AllianzQuittanceTable data={quittanceTable} />
        )}

        {insurerKey === "atlanta" && atlantaGarantiesVehiculeTable?.rows?.length > 0 && (
          <AtlantaGarantiesVehiculeTable data={atlantaGarantiesVehiculeTable} />
        )}

        {insurerKey === "atlanta" && atlantaPersonnesTable?.rows?.length > 0 && (
          <AtlantaGarantiesPersonnesTable data={atlantaPersonnesTable} />
        )}

        {insurerKey === "atlanta" && atlantaQuittanceTable?.rows?.length > 0 && (
          <AtlantaQuittanceTable data={atlantaQuittanceTable} />
        )}

        {insurerKey === "atlanta" && atlantaPeriodeGarantieTable?.rows?.length > 0 && (
          <AtlantaPeriodeGarantieTable data={atlantaPeriodeGarantieTable} />
        )}




        {/* ✅ MCMA: Désignation des risques table */}
        {insurerKey === "mcma" && mcmaGarantiesTable?.rows?.length > 0 && <McmaGarantiesTable data={mcmaGarantiesTable} />}

        {/* ✅ MCMA: Cotisations table */}
        {insurerKey === "mcma" && primeRecapTable?.row && <McmaCotisationsAnnuellesTable data={primeRecapTable} />}

        {insurerKey === "mcma" && cotisationComptantTable?.values && <McmaCotisationAuComptantTable data={cotisationComptantTable} />}

        {insurerKey === "mcma" && personnesTransporteesTable?.row && <McmaPersonnesTransporteesTable data={personnesTransporteesTable} />}

        {/* SANLAM tables */}
        {insurerKey === "sanlam" && decomptePrime && (
          <div style={{ ...styles.card, marginTop: 14 }}>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>{decomptePrime.title || "Décompte de prime"}</h2>
            {(decomptePrime.date_from || decomptePrime.date_to) && (
              <div style={{ marginTop: 6, opacity: 0.75, fontSize: 12 }}>
                {decomptePrime.date_from || "—"} → {decomptePrime.date_to || "—"}
              </div>
            )}
            <DecomptePrimeTable decomptePrime={decomptePrime} />
          </div>
        )}

        {insurerKey === "sanlam" && sanlamMainGaranties?.rows?.length > 0 && (
          <SanlamGarantiesPrimesTable data={sanlamMainGaranties} title="Garanties assurées (principales)" />
        )}

        {insurerKey === "sanlam" && sanlamAnnexGaranties?.rows?.length > 0 && (
          <SanlamGarantiesPrimesTable data={sanlamAnnexGaranties} title="Garanties (annexes)" />
        )}

        {insurerKey === "sanlam" && sanlamGarantiesTotal && sanlamGarantiesTotal !== "vide" && (
          <div style={{ ...styles.card, marginTop: 14 }}>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>Total</h2>
            <div style={{ marginTop: 6, fontSize: 18, fontWeight: 900, color: "#2f7dff" }}>
              {renderValue(sanlamGarantiesTotal)} DH
            </div>
          </div>
        )}

        {/* Raw JSON */}
        {showRaw && rawJson && (
          <div style={{ ...styles.card, marginTop: 14 }}>
            <h2 style={{ margin: 0 }}>Raw Extracted JSON</h2>
            <pre style={styles.mono}>{rawJson}</pre>
          </div>
        )}
      </div>
    </div>
  );
}
