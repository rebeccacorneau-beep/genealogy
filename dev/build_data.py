#!/usr/bin/env python3
"""
Seed generator for the Corneau / Parkinson family tree.

This is a ONE-TIME reconstruction of the ancestor chart from the source PDF.
It writes ../data/family-data.js  (window.FAMILY_DATA = {...}).

Going forward you can either:
  - edit data/family-data.js directly (it is plain, readable JSON), or
  - edit this script and re-run it:  python3 dev/build_data.py

Canonical data stores, per person, only their own facts + biological parents.
Spouses, children, and siblings are DERIVED at load time by the website, so
you never have to keep both sides of a relationship in sync.
"""

import json
import re
import os

people = {}
_order = []


def P(pid, first="", last="", middle="", maiden="", sex="",
      b="", d="", bp="", dp="", notes="", mother=None, father=None,
      spouses=None):
    """Register a person. mother/father are ids (or None)."""
    if pid in people:
        raise ValueError(f"duplicate id: {pid}")
    parents = [p for p in (father, mother) if p]
    people[pid] = {
        "id": pid,
        "first": first,
        "middle": middle,
        "maiden": maiden,     # birth surname, if different from `last`
        "last": last,
        "sex": sex,           # "M" | "F" | ""  (used for layout color only)
        "birth": {"date": b, "place": bp},
        "death": {"date": d, "place": dp},
        "notes": notes,
        "parents": parents,   # biological parents (0-2 ids)
        "spouses": list(spouses) if spouses else [],  # extra/explicit links
        "attachments": [],    # [{type, label, file}]  see README
        "photo": "",          # e.g. "assets/people/<id>/portrait.jpg"
    }
    _order.append(pid)
    return pid


# ============================================================================
# ROOT
# ============================================================================
P("cara-corneau", "Cara", "Corneau", middle="Sue", sex="F",
  mother="susan-parkinson", father="leo-corneau",
  notes="Root person of this chart.")
# --- demo of the photo + attachments feature (replace with real files) ---
people["cara-corneau"]["photo"] = "assets/people/cara-corneau/portrait.svg"
people["cara-corneau"]["attachments"] = [
    {"type": "photo", "label": "Portrait",
     "file": "assets/people/cara-corneau/portrait.svg"},
    {"type": "birth-certificate", "label": "Birth certificate",
     "file": "assets/people/cara-corneau/birth-certificate.svg"},
]

# ============================================================================
# MOTHER'S SIDE  —  PARKINSON
# ============================================================================
P("susan-parkinson", "Susan", "Corneau", middle="Margaret", maiden="Parkinson",
  sex="F", b="July 24, 1954",
  mother="margaret-white", father="john-a-parkinson")

P("leo-corneau", "Leo", "Corneau", middle="George", sex="M", b="February 6, 1952",
  mother="rita-brindamour", father="george-corneau")

# ---- White / Lashway line -------------------------------------------------
P("margaret-white", "Margaret", "Parkinson", middle="Mary", maiden="White", sex="F",
  b="June 29, 1930", d="June 20, 2024",
  mother="mary-lashway", father="william-white")

P("john-a-parkinson", "John", "Parkinson", middle="A.", sex="M",
  b="September 26, 1927", d="October 23, 2012",
  mother="annie-mccooey", father="lyle-parkinson")

P("mary-lashway", "Mary", "White", middle="L.", maiden="Lashway", sex="F",
  b="1897", d="1989", mother="celinda-amell", father="george-lashway")

P("william-white", "William", "White", middle="Zenophile", sex="M",
  b="1896", d="1986",
  notes="Surname changed from the French LeBlanc to White. #2 of 15 children.",
  mother="delma-christian", father="alexandre-leblanc")

P("celinda-amell", "Celinda", maiden="Amell", last="Lashway", sex="F",
  b="1873", d="1933")

P("george-lashway", "George", "Lashway", sex="M",
  b="January 17, 1873", d="May 2, 1949",
  mother="harriet-laford", father="george-lajoie")

P("harriet-laford", "Harriet", middle="M.", maiden="LaFord", last="LaJoie", sex="F",
  b="1850", d="1939")

P("george-lajoie", "George", "LaJoie", sex="M", b="1852", d="1924",
  notes="Son-in-law (surname Kinney) accused of murdering Bouvia; Kinney married "
        "Lena, daughter of George's second wife Alice Fisher.",
  mother="marguerite-roy", father="norbert-lajoie")

P("marguerite-roy", "Marguerite", maiden="Roy", last="Jarin-Lajoie", sex="F",
  b="1824", d="1896", notes="19 children; 7 died in childhood.")

P("norbert-lajoie", "Norbert", "Jarin-Lajoie", sex="M", b="1822", d="1887",
  mother="marie-boucher", father="joseph-gerin-lajoie")

P("marie-boucher", "Marie", middle="Josephte", maiden="Boucher", last="Gerin-Lajoie",
  sex="F", b="1778",
  notes="5th wife of Joseph Gerin Lajoie. Possibly sister of his 1st wife.")

P("joseph-gerin-lajoie", "Joseph", "Gerin Lajoie", sex="M", b="1768", d="1833",
  notes="5 wives, 21 children: 6 children died, all 5 wives died.")

# ---- Christian / LeBlanc line (under William White) ------------------------
P("delma-christian", "Delma", middle="Elizabeth", maiden="Christian", last="LeBlanc",
  sex="F", b="July 25, 1869", d="June 3, 1953", notes="#7 of 11 children.",
  mother="elizabeth-lemay", father="francois-christian")

P("alexandre-leblanc", "Alexandre", "LeBlanc", middle="J.", sex="M",
  b="1873", d="1957", notes="Emigrated from Canada to Elizabethtown, NY.",
  mother="marie-quesnel", father="pierre-leblanc")

P("elizabeth-lemay", "Elzabeth", middle="A.", maiden="LeMay", last="Christian",
  sex="F", b="December 1, 1831", d="November 20, 1920",
  mother="esther-ekemberg", father="jean-lemay")

P("francois-christian", "Francois", "Richard dit Christian", middle="Regis",
  sex="M", b="October 1835", d="December 4, 1916")

P("esther-ekemberg", "Esther", maiden="Ekemberg", last="LeMay", sex="F",
  b="March 24, 1795", d="After October 1855",
  notes="Had a twin brother who died in infancy.",
  mother="marie-daoust", father="christian-nekemberg")

P("jean-lemay", "Jean", "Lemay", middle="Marie", sex="M",
  b="May 1, 1801", d="Before October 1855")

P("marie-daoust", "Marie", middle="Josephe", maiden="Daoust", last="Nekemberg",
  sex="F", b="February 2, 1761", d="April 29, 1806")

P("christian-nekemberg", "Christian", "Nekemberg", middle="Frederic Chretien",
  sex="M", b="1746", d="September 18, 1808",
  bp="Manharst, Alsace, France",
  notes="Was a surgeon in Quebec, Canada.",
  mother="jacobine-coven", father="henry-eichenberg")

P("jacobine-coven", "Jacobine", middle="Magdeleine", maiden="Coven",
  last="Eichenberg", sex="F", b="1730", bp="Germany")

P("henry-eichenberg", "Henry", "Eichenberg", middle="E. Justus", sex="M",
  b="about 1730", bp="Manharts, Alsace")

P("marie-quesnel", "Marie", middle="Catherine", maiden="Quesnel", last="LeBlanc",
  sex="F", b="1826", d="1906", mother=None, father=None)

P("pierre-leblanc", "Pierre", "LeBlanc", sex="M", b="1822", d="1888",
  mother="urcule-lecuyer", father="alexis-leblanc-1787")

P("urcule-lecuyer", "Urcule", maiden="Lecuyer", last="LeBlanc", sex="F",
  b="1795", d="1877")

P("alexis-leblanc-1787", "Alexis", "LeBlanc", sex="M", b="1787", d="1873")

# ---- Parkinson / McCooey line ---------------------------------------------
P("annie-mccooey", "Annie", "Parkinson", middle="Mary", maiden="McCooey", sex="F",
  b="1898", d="1977", notes="Married Daniel Genac after her husband Lyle passed.",
  mother="katie-riley", father="john-mccooey")

P("lyle-parkinson", "Lyle", "Parkinson", middle="W.", sex="M",
  b="June 8, 1897", d="January 26, 1934", bp="Bennington, Vermont",
  notes="Twin brother, Leslie, died at age 1 year.",
  mother="nellie-whitman", father="john-albert-parkinson")

P("katie-riley", "Catherine", "McCooey", middle='Esther "Katie"', maiden="Riley",
  sex="F", b="July 26, 1874", d="December 10, 1916",
  notes="Died in childbirth, age 42.",
  mother="anastasia-thornton", father="john-riley")

P("john-mccooey", "John", "McCooey", middle="James", sex="M",
  b="July 15, 1865", d="December 16, 1932",
  mother="margaret-oneill", father="owen-mccooey")

P("anastasia-thornton", "Anastasia", maiden="Thornton", last="Riley", sex="F",
  b="1848", d="1902", notes="Had two sets of twins.",
  mother="bridget-maloney", father="john-patrick-thornton")

P("john-riley", "John", "Riley", sex="M", b="1848", d="1933",
  mother="catherine-maloney", father="owen-riley")

P("bridget-maloney", "Bridget", maiden="Maloney", last="Thornton", sex="F",
  b="1821", d="1894", bp="Ireland", dp="Beekmantown, NY",
  notes="Born in Ireland and moved to Beekmantown, NY. One set of twins.")

P("john-patrick-thornton", "John", "Thornton", middle="Patrick", sex="M",
  b="1818", d="1899", bp="Killeshandra, County Cavan, Ireland",
  mother="mary-finnegan", father="james-thornton")

P("mary-finnegan", "Mary", maiden="Finnegan", last="Thornton", sex="F",
  b="1801", d="1866", bp="Ireland", dp="Beekmantown, NY",
  mother="bridget-mccormick", father="mathew-finnegan")

P("bridget-mccormick", "Bridget", maiden="McCormick", last="Finnegan", sex="F")
P("mathew-finnegan", "Mathew", "Finnegan", sex="M")

P("james-thornton", "James", "Thornton", sex="M", b="1799", d="1882",
  bp="Ireland", dp="Beekmantown",
  mother="polly-curran", father="john-thornton")

P("polly-curran", "Polly", middle="Kate", maiden="Curran", last="Thornton", sex="F")
P("john-thornton", "John", "Thornton", sex="M")

P("catherine-maloney", "Catherine", maiden="Maloney", last="Riley", sex="F")
P("owen-riley", "Owen", "Riley", sex="M")

P("margaret-oneill", "Margaret", maiden="O'Neill", last="McCooey", sex="F",
  b="1824", d="1880", bp="County Monaghan, Ireland",
  notes="Death recorded as 1880 (possibly after).")

P("owen-mccooey", "Owen", "McCooey", sex="M", b="1819", d="1880",
  bp="County Armagh, Northern Ireland",
  notes="Married and moved to Altona, NY around 1858 (Irish immigration).")

# ---- Parkinson deep line --------------------------------------------------
P("nellie-whitman", "Nelli", "Parkinson", middle="Elizabeth", maiden="Whitman",
  sex="F", b="1871", d="1932")

P("john-albert-parkinson", "John", "Parkinson", middle="Albert", sex="M",
  b="1864", d="1912", bp="Quebec",
  mother="ann-marlin", father="robert-parkinson")

P("ann-marlin", "Ann", "Parkinson", maiden="Marlin", sex="F", b="1836", d="1882",
  notes="Died in childbirth, age 45. Had a twin sister, Mary Marlin.",
  mother="agnes-law", father="william-marlin")

P("robert-parkinson", "Robert", "Parkinson", sex="M", b="1841", d="1922",
  bp="Canada", mother="susannah-brown", father="george-parkinson-1807")

P("agnes-law", "Agnes", "Marlin", middle="Nancy", maiden="Law", sex="F",
  b="1799", d="1871", notes="Her brother married William Marlin's sister.")

P("william-marlin", "William", "Marlin", sex="M", b="1796", d="1874", bp="Ireland",
  father="james-marlin")

P("james-marlin", "James", "Marlin", sex="M")

P("susannah-brown", "Susannah", "Parkinson", maiden="Brown", sex="F",
  b="1815", d="1898", bp="Ireland", notes="Possible twin sister, Agnes.",
  mother="margaret-mcmullen", father="robert-brown")

P("george-parkinson-1807", "George", "Parkinson", sex="M", b="1807", d="1891",
  bp="England", mother="elizabeth-dickenson", father="john-parkinson-1695",
  notes="Link to the earlier Lancashire Parkinson line spans several "
        "generations that are not yet documented.")

P("margaret-mcmullen", "Margaret", maiden="McMullen", last="Brown", sex="F",
  b="1773", d="1846", bp="Ireland")

P("robert-brown", "Robert", "Brown", sex="M", b="1783", d="1831",
  mother="isobel-black", father="john-brown")

P("isobel-black", "Isobel", maiden="Black", last="Brown", sex="F", b="1765",
  notes="Age 19 when son Robert was born.")

P("john-brown", "John", "Brown", sex="M", b="1770",
  notes="Age 14 when son Robert was born.",
  mother="mary-macallester", father="james-brown")

P("mary-macallester", "Mary", maiden="MacAllester", last="Brown", sex="F")
P("james-brown", "James", "Brown", sex="M")

P("elizabeth-dickenson", "Elizabeth", maiden="Dickenson", last="Parkinson",
  sex="F", b="1781")

P("john-parkinson-1695", "John", "Parkinson", sex="M",
  b="1695", d="March 14, 1770", bp="Lancashire, England",
  mother=None, father="ralph-parkinson", spouses=["hannah-bond"])

P("hannah-bond", "Hannah", maiden="Bond", last="Parkinson", sex="F")

P("ralph-parkinson", "Ralph", "Parkinson", sex="M",
  b="circa 1665", d="December 9, 1718",
  father="john-richard-parkinson", spouses=["jenet-bell"])

P("jenet-bell", "Jenet", "Parkinson", maiden="Bell", sex="F",
  b="April 13, 1654", d="August 2, 1704")

P("john-richard-parkinson", "John", "Parkinson", middle="Richard", sex="M",
  b="May 5, 1640", d="January 12, 1719")

# ============================================================================
# FATHER'S SIDE  —  CORNEAU
# ============================================================================

# ---- Brindamour line ------------------------------------------------------
P("rita-brindamour", "Rita", "Corneau", middle="Sarah", maiden="Brindamour",
  sex="F", b="November 11, 1924", d="October 28, 2011",
  mother="marie-cantara", father="arthur-brindamour")

P("george-corneau", "George", "Corneau", middle="Joseph Etienne", sex="M",
  b="June 20, 1922", d="August 2, 1994",
  mother="hortense-fournier", father="amedee-corneau")

P("marie-cantara", "Marie", "Brindamour", middle="Anne Lea", maiden="Cantara",
  sex="F", b="1897", d="1955")

P("arthur-brindamour", "Joseph", "Brindamour", middle='"Arthur"', sex="M",
  b="1895", d="1964", mother="sarah-arpin", father="joseph-brindamour")

P("sarah-arpin", "Sarah", "Brindamour", middle="Marie Elizabeth", maiden="Arpin",
  sex="F", b="1872", d="1900",
  mother="adeline-champagne", father="pierre-arpin-1842")

P("joseph-brindamour", "Joseph", "Brindamour", sex="M", b="1874", d="1959",
  notes="Remarried Georgiana Fortier after Arpin's death.",
  mother="edesse-maillet", father="edouard-brindamour")

P("adeline-champagne", "Adeline", maiden="Beaugrand Champagne", last="Arpin",
  sex="F", b="1841")

P("pierre-arpin-1842", "Pierre", "Arpin Potvin", sex="M", b="1842",
  mother="marie-laroche", father="pierre-arpin-1805")

P("marie-laroche", "Marie", middle="Rose", maiden="Breard Laroche", last="Arpin",
  sex="F", b="1816")

P("pierre-arpin-1805", "Pierre", "Arpin", middle="Chrisologue", sex="M", b="1805",
  mother="angelique-gosselin", father="antoine-arpin")

P("angelique-gosselin", "Angelique", maiden="Gosselin", last="Arpin", sex="F",
  b="1784", d="1850")

P("antoine-arpin", "Antoine", "Arpin", middle="George", sex="M", b="1778", d="1853")

P("edesse-maillet", "Edesse", maiden="Mayer-Maillet", last="Brindamour", sex="F",
  b="1847", d="1915")

P("edouard-brindamour", "Edouard", "Gatineau-Brindamour", sex="M", b="1847", d="1929",
  mother="therese-demarais", father="etienne-brindamour-1821")

P("therese-demarais", "Therese", maiden="Demarais", last="Brindamour", sex="F",
  b="1816", d="1895")

P("etienne-brindamour-1821", "Etienne", "Brindamour", sex="M", b="1821", d="1881",
  mother="lucie-antaya", father="etienne-brindamour-1800")

P("lucie-antaya", "Lucie", maiden="Antaya-Peltier", last="Brindamour", sex="F",
  b="1802", d="1877")

P("etienne-brindamour-1800", "Etienne", "Brindamour", sex="M", b="1800",
  notes="Birth name: Gatineau. Alternate name: Peter Brown.",
  mother="judith-fontaine", father="etienne-gatineau-1779")

P("judith-fontaine", "Judith", middle="Marie", maiden="Fontaine", last="Brindamour",
  sex="F", b="1776")

P("etienne-gatineau-1779", "Etienne", "Gatineau dit Brindamour", sex="M",
  b="1779", d="1842",
  mother="marie-menard", father="jean-gatineau")

P("marie-menard", "Marie", middle="Louise", maiden="Menard", last="Gatineau",
  sex="F", b="1738", d="1816")

P("jean-gatineau", "Jean", "Gatineau Brindamour", sex="M", b="1732", d="1817",
  notes="Emigrated from France to Canada.")

# ---- Fournier line --------------------------------------------------------
P("hortense-fournier", "Hortense", "Corneau", maiden="Fournier", sex="F",
  b="March 4, 1894", d="February 24, 1985",
  mother="delphine-coderre", father="paul-fournier")

P("amedee-corneau", "Amedee", "Corneau", middle="Joseph", sex="M",
  b="April 8, 1895", d="November 24, 1959",
  mother="josephine-hemond", father="joseph-corneau-1867")

P("delphine-coderre", "Marie-Delphine", maiden="Coderre", last="Fournier", sex="F",
  b="1873", d="1941")

P("paul-fournier", "Paul", "Fournier", middle="Joseph", sex="M", b="1872", d="1956",
  mother="philomene-leduc", father="augustin-fournier-1830")

P("philomene-leduc", "Philomene", maiden="Leduc", last="Fournier", sex="F", b="1840")

P("augustin-fournier-1830", "Augustin", "Fournier Lagrenade", middle="Hormidas",
  sex="M", b="1830", d="May 12, 1885",
  mother="appoline-maurice", father="augustin-fournier-1798")

P("appoline-maurice", "Appoline", maiden="Maurice", last="Fournier", sex="F", b="1805")

P("augustin-fournier-1798", "Augustin", "Fournier", sex="M",
  b="May 16, 1798", d="September 19, 1871")

# ---- Hemond / Corneau line ------------------------------------------------
P("josephine-hemond", "Josephine", "Corneau", maiden="Hemond", sex="F",
  b="September 11, 1869", d="February 9, 1954",
  mother="mathilde-dubois", father="johnny-hemond")

P("joseph-corneau-1867", "Joseph", "Corneau", sex="M", b="1867", d="1943",
  bp="95 Ashley St, Providence, Rhode Island; later Central Falls, RI",
  mother="suzanne-laberge", father="joseph-corneau-1847")

P("mathilde-dubois", "Mathilde", maiden="Dubois", last="Hemond", sex="F",
  b="1848", d="1885", mother="marie-drouin", father="firmin-dubois")

P("johnny-hemond", "Jean", "Hemond", middle='"Johnny"', sex="M", b="1845", d="1933",
  mother="josephite-gosselin", father="jean-hemmond-1812")

P("marie-drouin", "Marie", middle="Claire", maiden="Drouin", last="Dubois", sex="F",
  b="1825", d="1911")

P("firmin-dubois", "Firmin", "Dubois", sex="M", b="1824", d="1901",
  mother="marie-demers", father="francois-dubois")

P("marie-demers", "Marie", middle="Anne", maiden="Demers", last="Dubois", sex="F",
  b="1795", d="1873")

P("francois-dubois", "Francois", "Dubois Lafrance", middle="Xavier", sex="M",
  b="1791", d="1867")

P("josephite-gosselin", "Josephite", maiden="Gosselin", last="Hemond", sex="F",
  b="1816", d="1891")

P("jean-hemmond-1812", "Jean", "Hemond", sex="M", b="1812", d="1879",
  notes="Birth name: Jean Baptiste Emondt.")

P("suzanne-laberge", "Suzanne", "Corneau", maiden="Laberge", sex="F", b="1843",
  notes="Surname also recorded as Lapalme, Leberge, Lawbosh, or Labrousse.",
  mother="francoise-lefebvre", father="guillaume-laberge")

P("joseph-corneau-1847", "Joseph", "Corneau", sex="M", b="1847", d="1897",
  notes="Born in Bolivia? Stone mason by trade. Surname also seen as "
        "Corno, Cornu, or Cornole.",
  mother="cecile-leclaire", father="alexis-corneau-1806")

P("francoise-lefebvre", "Francoise", maiden="Lefebvre", last="Laberge", sex="F",
  b="October 16, 1795", d="March 1885")

P("guillaume-laberge", "Guillaume", "Laberge", sex="M", b="March 18, 1795")

P("cecile-leclaire", "Cecile", maiden="Leclaire", last="Corneau", sex="F",
  b="November 12, 1813", d="March 13, 1901", notes="Surname also seen as Leclerc.")

P("alexis-corneau-1806", "Alexis", "Corneau", middle="Adolphe", sex="M",
  b="September 22, 1806", d="March 14, 1877", notes="Birth year 1806 or 1808.",
  mother="marie-leblanc-1787", father="alexis-corneau-1773")

P("marie-leblanc-1787", "Marie-Josephe", maiden="LeBlanc", last="Corneau", sex="F",
  b="January 20, 1787", d="July 30, 1834")

P("alexis-corneau-1773", "Alexis", "Corneau", middle="Joseph", sex="M",
  b="September 17, 1773", d="May 14, 1854")


# ============================================================================
# VALIDATE + WRITE
# ============================================================================
def year(s):
    m = re.search(r"(1[5-9]\d\d|20\d\d)", s or "")
    return int(m.group(1)) if m else None


errors = []
for pid, p in people.items():
    for par in p["parents"]:
        if par not in people:
            errors.append(f"{pid}: unknown parent id '{par}'")
    for sp in p["spouses"]:
        if sp not in people:
            errors.append(f"{pid}: unknown spouse id '{sp}'")

if errors:
    raise SystemExit("DATA ERRORS:\n" + "\n".join(errors))

data = {
    "meta": {
        "title": "Corneau / Parkinson Family Tree",
        "root": "cara-corneau",
        "source": "CorneauParkinson_Family_Tree.pdf",
        "generated": "seed",
    },
    "people": [people[pid] for pid in _order],
}

out_dir = os.path.join(os.path.dirname(__file__), "..", "data")
out_path = os.path.abspath(os.path.join(out_dir, "family-data.js"))
with open(out_path, "w", encoding="utf-8") as f:
    f.write("// Auto-generated by dev/build_data.py — safe to edit directly.\n")
    f.write("// Each person stores only their own facts + biological parents.\n")
    f.write("// Spouses, children, and siblings are derived by the app.\n")
    f.write("window.FAMILY_DATA = ")
    json.dump(data, f, ensure_ascii=False, indent=2)
    f.write(";\n")

print(f"Wrote {out_path}")
print(f"People: {len(people)}")
roots = [pid for pid, p in people.items() if not p["parents"]]
print(f"Ancestral roots (no parents recorded): {len(roots)}")
