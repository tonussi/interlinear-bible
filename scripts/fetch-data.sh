#!/usr/bin/env bash
# Downloads STEPBible tagged Hebrew/Greek texts + lexicons (CC BY 4.0, Tyndale House / STEPBible.org)
set -euo pipefail
RAW="$(dirname "$0")/../data/raw"
mkdir -p "$RAW"
BASE="https://raw.githubusercontent.com/STEPBible/STEPBible-Data/master"
FILES=(
  "Translators Amalgamated OT+NT/TAHOT Gen-Deu - Translators Amalgamated Hebrew OT - STEPBible.org CC BY.txt"
  "Translators Amalgamated OT+NT/TAHOT Jos-Est - Translators Amalgamated Hebrew OT - STEPBible.org CC BY.txt"
  "Translators Amalgamated OT+NT/TAHOT Job-Sng - Translators Amalgamated Hebrew OT - STEPBible.org CC BY.txt"
  "Translators Amalgamated OT+NT/TAHOT Isa-Mal - Translators Amalgamated Hebrew OT - STEPBible.org CC BY.txt"
  "Translators Amalgamated OT+NT/TAGNT Mat-Jhn - Translators Amalgamated Greek NT - STEPBible.org CC-BY.txt"
  "Translators Amalgamated OT+NT/TAGNT Act-Rev - Translators Amalgamated Greek NT - STEPBible.org CC-BY.txt"
  "Lexicons/TBESH - Translators Brief lexicon of Extended Strongs for Hebrew - STEPBible.org CC BY.txt"
  "Lexicons/TBESG - Translators Brief lexicon of Extended Strongs for Greek - STEPBible.org CC BY.txt"
)
for f in "${FILES[@]}"; do
  n="$(basename "$f" | cut -d' ' -f1-2 | sed 's/ -$//; s/ /_/')"; out="$RAW/$n.txt"
  [ -s "$out" ] && { echo "skip $out"; continue; }
  echo "get  $out"
  curl -fsSL "$BASE/$(printf '%s' "$f" | sed 's/ /%20/g; s/+/%2B/g')" -o "$out"
done
