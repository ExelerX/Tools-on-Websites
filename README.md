# Tools on Websites

Statische Browser-Tools von **ExelerX** für Minecraft, Discord, Roblox und Text.

Die [GitHub-Pages-Startseite](https://exelerx.github.io/Tools-on-Websites/) zeigt den veröffentlichten Stand. Eine neue Ausgabe auf einem Arbeitsbranch wird dadurch nicht automatisch veröffentlicht.

## Versionen in diesem Checkout

| Tool | Neue Version | Vorgänger |
| --- | --- | --- |
| [Tool-Übersicht](index.html) | 1.1 | Übersicht 1.0 |
| Minecraft Resource Pack Combiner | [1.6](Minecraft/Combiner/1.6/index.html) | [1.5](Minecraft/Combiner/1.5/index.html) · [1.4 Kompakt](Minecraft/Combiner/1.4/index.html) |
| Minecraft Resource Pack Creator | [1.0-beta.2](<Minecraft/Combiner/Creator (Beta)/1.0-beta.2/index.html>) | [Beta](<Minecraft/Combiner/Creator (Beta)/resourcepack-creator.html>) |
| Discord Timestamp Picker | [1.2](Discord/1.2/index.html) | [1.1](Discord/index.html) |
| Roblox Join-Link | [1.1](<Roblox/Join Game Link/1.1/index.html>) | [Original](<Roblox/Join Game Link/index.html>) |
| Roblox Random Game | [1.1](<Roblox/Randome Game/1.1/index.html>) | [Original](<Roblox/Randome Game/index.html>) |
| RBX Jump | [1.0-beta.2](Roblox/Combined/1.0-beta.2/index.html) | [Beta](Roblox/Combined/rbx-jump_beta.html) |
| Letter to Number | [5.5](LettertoNumber/LettertoNumber_New_5.5.html) | [5.4](LettertoNumber/LettertoNumber_New_5.4.html) · [Original](LettertoNumber/LettertoNumber.html) |
| Popup-Simulation | [1.1](Prank-Links/1.1/index.html) | Ältere Prank-Varianten bleiben im Archiv; sie öffnen zum Teil echte Popups oder spielen einen Überraschungseffekt ab. |

Die alten Dateipfade bleiben erhalten. Bei den unnummerierten Betas kennzeichnet `beta.2` die zweite öffentliche Entwicklungsausgabe des jeweiligen Tools; es ist keine stabile 1.0.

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
