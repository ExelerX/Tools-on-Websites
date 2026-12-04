# Tools on Websites

Statische Browser-Tools von **ExelerX** für Minecraft, Discord, Roblox und Text.

**[Tool-Übersicht 1.1 im Browser öffnen](https://rawcdn.githack.com/ExelerX/Tools-on-Websites/9e16ae9bb68d512fc508bf72575f80eb24a2de1a/index.html)** · [Versionsübersicht im Browser öffnen](https://rawcdn.githack.com/ExelerX/Tools-on-Websites/9e16ae9bb68d512fc508bf72575f80eb24a2de1a/versions.html)

## Tools im Browser öffnen

Die neuen Versionen laufen als **Vorschau über raw.githack** direkt aus einem festen GitHub-Commit. Das ist keine Veröffentlichung auf GitHub Pages. Die Spalte „Bisherige Live-Versionen“ verlinkt weiterhin direkt auf GitHub Pages.

| Tool | Neue Version im Browser | Bisherige Live-Versionen | Quellcode |
| --- | --- | --- | --- |
| Minecraft Resource Pack Combiner | [1.6 öffnen](https://rawcdn.githack.com/ExelerX/Tools-on-Websites/9e16ae9bb68d512fc508bf72575f80eb24a2de1a/Minecraft/Combiner/1.6/index.html) | [1.5](https://exelerx.github.io/Tools-on-Websites/Minecraft/Combiner/1.5/index.html) · [1.4 Kompakt](https://exelerx.github.io/Tools-on-Websites/Minecraft/Combiner/1.4/index.html) | [Datei](Minecraft/Combiner/1.6/index.html) |
| Minecraft Resource Pack Creator | [1.0-beta.2 öffnen](https://rawcdn.githack.com/ExelerX/Tools-on-Websites/9e16ae9bb68d512fc508bf72575f80eb24a2de1a/Minecraft/Combiner/Creator%20%28Beta%29/1.0-beta.2/index.html) | [Beta](https://exelerx.github.io/Tools-on-Websites/Minecraft/Combiner/Creator%20%28Beta%29/resourcepack-creator.html) | [Datei](Minecraft/Combiner/Creator%20%28Beta%29/1.0-beta.2/index.html) |
| Discord Timestamp Picker | [1.2 öffnen](https://rawcdn.githack.com/ExelerX/Tools-on-Websites/9e16ae9bb68d512fc508bf72575f80eb24a2de1a/Discord/1.2/index.html) | [1.1](https://exelerx.github.io/Tools-on-Websites/Discord/index.html) | [Datei](Discord/1.2/index.html) |
| Roblox Join-Link | [1.1 öffnen](https://rawcdn.githack.com/ExelerX/Tools-on-Websites/9e16ae9bb68d512fc508bf72575f80eb24a2de1a/Roblox/Join%20Game%20Link/1.1/index.html) | [Original](https://exelerx.github.io/Tools-on-Websites/Roblox/Join%20Game%20Link/index.html) | [Datei](Roblox/Join%20Game%20Link/1.1/index.html) |
| Roblox Random Game | [1.1 öffnen](https://rawcdn.githack.com/ExelerX/Tools-on-Websites/9e16ae9bb68d512fc508bf72575f80eb24a2de1a/Roblox/Randome%20Game/1.1/index.html) | [Original](https://exelerx.github.io/Tools-on-Websites/Roblox/Randome%20Game/index.html) | [Datei](Roblox/Randome%20Game/1.1/index.html) |
| RBX Jump | [1.0-beta.2 öffnen](https://rawcdn.githack.com/ExelerX/Tools-on-Websites/9e16ae9bb68d512fc508bf72575f80eb24a2de1a/Roblox/Combined/1.0-beta.2/index.html) | [Beta](https://exelerx.github.io/Tools-on-Websites/Roblox/Combined/rbx-jump_beta.html) | [Datei](Roblox/Combined/1.0-beta.2/index.html) |
| Letter to Number | [5.5 öffnen](https://rawcdn.githack.com/ExelerX/Tools-on-Websites/9e16ae9bb68d512fc508bf72575f80eb24a2de1a/LettertoNumber/LettertoNumber_New_5.5.html) | [5.4](https://exelerx.github.io/Tools-on-Websites/LettertoNumber/LettertoNumber_New_5.4.html) · [Original](https://exelerx.github.io/Tools-on-Websites/LettertoNumber/LettertoNumber.html) | [Datei](LettertoNumber/LettertoNumber_New_5.5.html) |
| Popup-Simulation | [1.1 öffnen](https://rawcdn.githack.com/ExelerX/Tools-on-Websites/9e16ae9bb68d512fc508bf72575f80eb24a2de1a/Prank-Links/1.1/index.html) | Keine harmlose Live-Vorschau | [Datei](Prank-Links/1.1/index.html) |

Die alten Dateipfade bleiben erhalten. Bei den unnummerierten Betas kennzeichnet `beta.2` die zweite Entwicklungsausgabe des jeweiligen Tools; es ist keine stabile 1.0. Alte Prank-Varianten mit automatischen Fenstern oder Überraschungseffekten sind hier bewusst nicht verlinkt.

## Lokal ausprobieren

Im Repo-Ordner einen lokalen Webserver starten, damit Browser auch die JavaScript-Module laden:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Danach [http://127.0.0.1:8000](http://127.0.0.1:8000) öffnen. Die Roblox-App kann nur auf einem Gerät mit passender Installation geöffnet werden. Für Live-Discovery in RBX Jump und für externe ZIP-Bibliotheken kann eine Internetverbindung erforderlich sein.

Den statischen Pfadtest starten:

```sh
python3 tests/check-links.py
```
