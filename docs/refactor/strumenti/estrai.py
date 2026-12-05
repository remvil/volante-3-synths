"""Divide un app/index.html "a file unico" (come su main) nei file di src/.

Serve per ripartire da main: dopo l'estrazione si applicano formattazione,
rinomine e intestazioni (vedi docs/refactor/PIANO.md).

Uso: python docs/refactor/strumenti/estrai.py percorso/index.html cartella/src
"""
import os
import re
import sys

CORE = {"STATO": "01-stato", "AUDIO": "02-audio", "TASTI: routing": "03-tasti", "CLOCK": "04-clock-sequencer",
        "UI": "05-interfaccia", "DRUMPAD": "06-drumpad", "EFFETTI DRUMPAD": "07-drumpad-effetti", "MIDI": "08-midi",
        "POLIFONICO (stile Prophet-5)": "09-poli8",
        "DISPLAY Novation SL MkII (protocollo Automap, template Ableton)": "10-display-sl-mk2",
        "DISPLAY Novation SL MkIII (modo InControl)": "11-display-sl-mk3", "SYNTH BASSO (Volante-B)": "12-basso",
        "BACKUP: esporta / importa tutto": "13-backup", "REGISTRATORE": "14-registratore"}
EXT = [("vista Mac", "vista-mac-fila-live"), ("Giri di basso", "basso-giri-dimostrativi"),
       ("Volante-3 mono", "volante3-banchi-e-pannello"), ("Poli 8: viste", "poli8-viste"),
       ("più tastiere", "piu-tastiere"), ("Lingua", "lingua"), ("MIDI Learn su tutti", "midi-learn"),
       ("pagina LIVE", "pagina-live"), ("mappatura libera", "mappatura-libera"),
       ("menu dei programmi", "menu-programmi-fila-tastiera"), ("interruttori del pannello", "interruttori-learn"),
       ("registro MIDI", "registro-midi-finestre"), ("BACKUP: esporta / importa le impostazioni", "backup-scegliendo-cosa"),
       ("Spostare e copiare programmi", "sposta-copia-programmi")]


def main(page, src):
    html = open(page, encoding="utf-8").read()

    def w(rel, text):
        p = os.path.join(src, rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        open(p, "w", encoding="utf-8", newline="").write(text)

    out = []
    m = re.search(r"<style>\n(.*?)</style>", html, re.S)
    lines = m.group(1).split("\n")
    cut = max(i for i, l in enumerate(lines) if l.startswith("@font-face")) + 1
    w("css/caratteri.css", "\n".join(lines[:cut]) + "\n")
    w("css/stile.css", "\n".join(lines[cut:]))
    out += [html[:m.start()], "<style>\n<!-- @css css/caratteri.css --><!-- @css css/stile.css --></style>"]
    pos, n_ext = m.end(), 0
    for m in re.finditer(r"<script([^>]*)>(.*?)</script>", html, re.S):
        if m.start() < pos:
            continue
        out.append(html[pos:m.start()])
        attrs, body = m.group(1), m.group(2)
        if "embSamples" in attrs:
            rels = ["assets/campioni.json"]
            w(rels[0], body)
        elif "polyWorkletSrc" in attrs:
            rels = ["audio/poli8-worklet.js"]
            w(rels[0], body)
        else:
            head = body.lstrip("\n").split("\n", 1)[0]
            if head.startswith("// =============== STATO"):
                parts = re.split(r"(?m)^(?=// =============== )", body)
                rels = []
                for i, part in enumerate(parts[1:]):
                    title = re.match(r"// =============== (.*?) ===============", part).group(1)
                    rel = f"js/core/{CORE[title]}.js"
                    w(rel, (parts[0] if i == 0 else "") + part)
                    rels.append(rel)
            else:
                n_ext += 1
                name = next((v for k, v in EXT if k in head), None) or "nuova-estensione"
                rels = [f"js/estensioni/{n_ext:02d}-{name}.js"]
                w(rels[0], body)
        out.append(f"<script{attrs}><!-- @raw {' '.join(rels)} --></script>")
        pos = m.end()
    out.append(html[pos:])
    w("index.html", "".join(out))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
