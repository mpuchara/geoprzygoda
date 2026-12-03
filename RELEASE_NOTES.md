GeoPrzygoda — integracja mapy Android

- Widok świata korzysta z jednej rastrowej warstwy 238 flag przyciętych do geometrii mapy. Przy zbliżeniu WebView ładuje widoczne flagi na szczegółowych obrysach i ma awaryjny wariant SVG.
- Kafelki wzorców SVG pozycjonują flagę wewnątrz kafelka. Test pikseli potwierdza widoczne czarny, żółty i czerwony pas Belgii.
- Do atlasu dodano wyszukiwarkę wysp i archipelagów oraz szczegółowe dane Natural Earth 1:10m. Małe wyspy w widoku świata mają jednolite wypełnienie, z zachowaniem zaakceptowanego układu Kanady.
- Aktualizowanie flag przy zbliżeniu jest wstrzymywane do zakończenia gestu, także podczas gestu dwoma palcami.
- W panelu istniejącej kampanii pojawiają się animowane oddziały z flagami. Animację zatrzymuje pauza, a zakończenie bitwy zamyka warstwę oddziałów.
- Na mapie bitwy mały znacznik piechoty z flagą zastępuje duże koła. Znacznik i etykieta celu zachowują czytelny rozmiar przy zmianie przybliżenia.
- Ekran powitalny zapamiętuje również wybór gry jako gość.
- Baza pochodzi z #37 wraz z #42–#43, poprawkami #44–#45 i animacją z #41. Zawiera odpowiedniki wyszukiwarki z #35 oraz mechanizmów renderowania rozpatrywanych w #31, #32, #34, #36 i #39.

Do odbioru na Samsungu pozostają kształty i kompletność symboli flag, płynność mapy i aktualizacja APK z zachowaniem zapisu. Ruch wojsk między prowincjami, kontrataki, osobne światy, Kronika Świata i historyczna geometria 1939–1945 pozostają w planie rozwoju.

## Plan 7 — Tryby gry i nagrody

- 🎮 Menu Tryby gry obok ustawień, łagodna animacja i interfejs dotykowy.
- ⚔️ Kampania korzysta z istniejących prowincji i sojuszy; kreator osobistej flagi w panelu kampanii.
- 🏰 Podróż w czasie: sześć sprawdzonych krajów, przesuwana oś czasu, historia i dostępne dawne flagi.
- 🏆 Trzy dobrowolne wyzwania dziennie (+15/+15/+20 pkt), bez kar za pominięcie i bez wielokrotnego przyznania punktów.
- 🛒 Sklep za punkty: motywy mapy, ozdobne ramki, odznaki i efekty. Bez płatności.
- 👥 Lokalny quiz dla dwóch osób na jednym telefonie oraz kopiowanie/udostępnianie wyników.
- 💾 Punkty, przedmioty, ukończone zadania i własne flagi są zapamiętywane offline.
- ✅ Plan 6 zachowany: 251 kart państw, sześć historii i pamięć pseudonimu.
- ✅ Mapa, 238 flag narodowych, bitwy, prowincje, muzyka i quiz zachowane.

Test Chromium/Android build obejmuje nowe tryby. Płynność w Android WebView należy jeszcze sprawdzić na prawdziwym telefonie.
