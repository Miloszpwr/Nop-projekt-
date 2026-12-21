# Gra Piwna – sieć dostaw 1-2-4 (Browar → 2 Hurtownie → 4 Sklepy)

Aplikacja webowa do przeprowadzenia **Beer Distribution Game** na zajęciach (PWr, Inżynieria Systemów).
HTML + CSS + JavaScript + Firebase Realtime Database. Bez własnego serwera, gotowa na darmowy hosting statyczny.

## Struktura

```
app/                      ← to wrzucasz na hosting
  index.html              widok zespołu (gracza)
  host.html               panel prowadzącego (PIN)
  css/style.css
  js/firebase-config.js   ← TU wklejasz konfigurację swojego projektu Firebase
  js/engine.js            silnik gry (cała matematyka – bez Firebase)
  js/player.js            logika widoku zespołu
  js/host.js              logika panelu prowadzącego (przelicza rundy)
  js/results.js           ranking, wykresy Chart.js, eksport CSV/PNG
  js/fb.js                warstwa Firebase (+ przełącznik trybu demo)
  js/fake-db.js           tryb demo: baza w localStorage, bez internetu
database.rules.json       reguły bezpieczeństwa bazy
firebase.json             konfiguracja Firebase Hosting (opcjonalnie)
docs/01-firebase-i-hosting.md        konfiguracja krok po kroku
docs/02-scenariusz-i-checklista.md   scenariusz zajęć + checklista testu 10 stycznia
tests/engine-test.html    testy silnika, w tym scenariusz z checklisty (otwórz w przeglądarce)
tests/smoke.html          automatyczny przebieg gry: prowadzący + 7 zespołów (tryb demo)
```

## Szybki start

1. **Bez Firebase (tryb demo, do ćwiczeń):** w folderze projektu uruchom `python -m http.server 8000`
   i otwórz `http://localhost:8000/app/host.html?demo=1`. Zespoły otwieraj w kolejnych kartach tej samej przeglądarki
   (`http://localhost:8000/app/index.html`). Wyjście z trybu demo: kliknij żółty znacznik „TRYB DEMO ✕”.
2. **Na zajęcia (Firebase):** postępuj według [docs/01-firebase-i-hosting.md](docs/01-firebase-i-hosting.md).
3. **Przed zajęciami:** przejdź [checklistę testu](docs/02-scenariusz-i-checklista.md) (10 stycznia).

Strony nie działają po otwarciu pliku z dysku (`file://`) – moduły JavaScript wymagają serwera HTTP (lokalnie wystarczy `python -m http.server`).

## Jak to działa (w skrócie)

- Każdy zespół loguje się anonimowo (Firebase Auth) i zajmuje rolę. Rola jest przypisana do urządzenia –
  po odświeżeniu strony zespół wraca do niej automatycznie; prowadzący może rolę „zwolnić”, gdy padnie telefon.
- Zespół zapisuje tylko swoje zamówienie. **Przeglądarka prowadzącego przelicza rundę** (plik `engine.js`)
  i zapisuje każdemu zespołowi osobny widok – zespół technicznie nie ma dostępu do danych innych zespołów
  (pilnują tego reguły w `database.rules.json`).
- Kolejność w rundzie: 1) dostawy → 2) nowe zamówienia → 3) wysyłka (przy brakach podział proporcjonalny
  `round(Zapas·D_A/(D_A+D_B))`, zaległości osobno dla każdego odbiorcy) → 4) punktacja (+3 za wysłaną beczkę,
  −0,5 za beczkę w magazynie, −1 za beczkę zaległości) → 5) zamówienia (Browar: produkcja bez opóźnienia informacyjnego).
- Brak decyzji zespołu przed końcem rundy = powtórzenie jego ostatniego zamówienia (oznaczone `*`).
- Wynik: `Zysk / (Koszt magazynowania + Koszt braków)`; koszt 0 → „∞”.

## Testy

```
python -m http.server 8000
```
- `http://localhost:8000/tests/engine-test.html` – matematyka gry (podział, opóźnienia, bilans beczek…)
- `http://localhost:8000/tests/smoke.html` – pełny przebieg w trybie demo (trwa ok. 1 min, **czyści dane demo** w tej przeglądarce)
