# Konfiguracja Firebase i darmowego hostingu – krok po kroku

Czas: ok. 15 minut za pierwszym razem. Potrzebne: konto Google i przeglądarka.
Wszystko mieści się w darmowym planie **Spark** (limit 100 jednoczesnych połączeń – my potrzebujemy ok. 25–30).

> Nazwy przycisków w konsoli Firebase są po angielsku i co jakiś czas Google lekko zmienia menu.
> Jeśli czegoś nie widzisz, wpisz nazwę (np. „Realtime Database”) w wyszukiwarkę u góry konsoli.

---

## Krok 1. Utwórz projekt Firebase

1. Wejdź na <https://console.firebase.google.com> i zaloguj się kontem Google.
2. **Create a project / Dodaj projekt** → nazwa np. `gra-piwna-pwr` → Continue.
3. Google Analytics: **wyłącz** (niepotrzebne) → **Create project** → poczekaj → Continue.

## Krok 2. Włącz logowanie anonimowe

Gracze nie zakładają kont – aplikacja loguje każde urządzenie anonimowo (dzięki temu baza wie, który telefon „trzyma” którą rolę).

1. Menu po lewej: **Build → Authentication** → **Get started**.
2. Zakładka **Sign-in method** → **Anonymous** → przełącz **Enable** → **Save**.

## Krok 3. Utwórz bazę danych (Realtime Database)

1. Menu po lewej: **Build → Realtime Database** → **Create Database**.
2. Lokalizacja: **Belgium (europe-west1)** → Next.
3. Tryb: **Start in locked mode** → **Enable**.
4. Wejdź w zakładkę **Rules**, usuń całą zawartość i wklej zawartość pliku **`database.rules.json`** z tego repozytorium → **Publish**.
5. Skopiuj adres bazy widoczny u góry zakładki **Data** (wygląda jak
   `https://gra-piwna-pwr-default-rtdb.europe-west1.firebasedatabase.app`) – przyda się za chwilę.

> To nie jest Firestore. Używamy **Realtime Database** (prostsza i szybsza do tego typu gry).

## Krok 4. Zarejestruj aplikację webową i wklej konfigurację

1. Ikona ⚙ obok „Project Overview” → **Project settings**.
2. Na dole, w sekcji **Your apps**, kliknij ikonę **`</>`** (Web).
3. Nazwa np. `gra-piwna` → **nie** zaznaczaj Firebase Hosting (możesz to zrobić później) → **Register app**.
4. Pojawi się kod z obiektem `const firebaseConfig = { ... }`. Skopiuj **zawartość nawiasów klamrowych**.
5. Otwórz plik **`app/js/firebase-config.js`** i podmień wartości. Wynik ma wyglądać mniej więcej tak:

   ```js
   export const firebaseConfig = {
     apiKey: "AIzaSy...",
     authDomain: "gra-piwna-pwr.firebaseapp.com",
     databaseURL: "https://gra-piwna-pwr-default-rtdb.europe-west1.firebasedatabase.app",
     projectId: "gra-piwna-pwr",
     storageBucket: "gra-piwna-pwr.appspot.com",
     messagingSenderId: "123456789",
     appId: "1:123456789:web:abc123",
   };
   ```

6. **Sprawdź, czy jest `databaseURL`.** Jeśli w skopiowanym kodzie go nie ma, dopisz ręcznie adres z kroku 3.5.

> Te dane nie są tajne – mogą leżeć w publicznym repozytorium. Bezpieczeństwo zapewniają reguły bazy z kroku 3.4.

## Krok 5. Sprawdź lokalnie (2 minuty)

W folderze projektu (tam, gdzie jest `README.md`) uruchom w terminalu:

```
python -m http.server 8000
```

- Panel prowadzącego: <http://localhost:8000/app/host.html> → „Nowa gra” → wpisz PIN → powinien pojawić się kod pokoju.
- Zespół: <http://localhost:8000/app/index.html> w **innej przeglądarce** lub oknie incognito → wpisz kod pokoju → wybierz rolę.

Jeśli w panelu widać „● połączono” i rola pojawia się jako zajęta – Firebase działa.
(Strona otwarta bezpośrednio z dysku, `file://…`, nie zadziała – potrzebny jest serwer HTTP.)

---

## Krok 6. Publikacja w internecie – wybierz JEDEN sposób

### Sposób A: Netlify Drop (najprostszy, bez instalowania czegokolwiek)

1. Załóż darmowe konto na <https://app.netlify.com> (np. przez GitHub lub e-mail) i zaloguj się.
   *(Bez konta strona zostanie usunięta po godzinie.)*
2. Wejdź na <https://app.netlify.com/drop>.
3. Przeciągnij **folder `app`** (cały folder, z już uzupełnionym `firebase-config.js`) na stronę.
4. Po kilku sekundach dostaniesz adres typu `https://nazwa-123.netlify.app`. W ustawieniach strony
   (**Site configuration → Change site name**) możesz zmienić nazwę, np. `gra-piwna-pwr.netlify.app`.
5. Aktualizacja: w zakładce **Deploys** przeciągnij folder `app` ponownie.

### Sposób B: Firebase Hosting (wszystko w jednym projekcie)

Wymaga Node.js (<https://nodejs.org>, wersja LTS).

```
npm install -g firebase-tools
firebase login
firebase use --add          # wybierz swój projekt, alias: default
firebase deploy
```

Plik `firebase.json` jest już przygotowany: publikuje folder `app` **oraz** reguły bazy z `database.rules.json`.
Adres: `https://TWOJ-PROJEKT.web.app`.

### Sposób C: GitHub Pages

1. Utwórz **publiczne** repozytorium na GitHubie.
2. **Add file → Upload files** → przeciągnij **zawartość** folderu `app` (pliki `index.html`, `host.html`
   oraz foldery `css` i `js` – tak, by `index.html` był w głównym katalogu repozytorium) → **Commit**.
3. **Settings → Pages** → Source: **Deploy from a branch** → Branch: `main`, folder `/ (root)` → **Save**.
4. Po 1–2 minutach strona działa pod `https://TWOJ-LOGIN.github.io/NAZWA-REPO/`.

---

## Krok 7. Przygotowanie przed zajęciami

- Adres dla graczy: `https://…/index.html?room=KOD` – panel prowadzącego pokazuje gotowy link po utworzeniu gry.
  Najwygodniej zrobić z niego kod QR (np. w dowolnym generatorze QR) i pokazać na rzutniku.
- Panel prowadzącego: `https://…/host.html`.
- PIN prowadzącego: użyjcie **6–8 cyfr** (krótki PIN łatwiej zgadnąć) i nie pokazujcie go graczom.
- Kolejną grę zawsze zaczynajcie przyciskiem **„Nowa gra”** (nowy kod pokoju) – stare gry nie przeszkadzają.

## Co dokładnie chronią reguły bazy (`database.rules.json`)

| Dane | Kto czyta | Kto zapisuje |
|---|---|---|
| Ustawienia, silnik gry, kopie rund | tylko prowadzący | tylko prowadzący |
| Pulpit zespołu (`views/<rola>`) | tylko ten zespół i prowadzący | tylko prowadzący |
| Zamówienie zespołu | ten zespół i prowadzący | ten zespół – tylko w bieżącym tygodniu i gdy runda nie jest zamykana; prowadzący zawsze |
| Lista zajętych ról, status gry, zegar | wszyscy zalogowani | rolę zajmuje tylko jej właściciel; resztę prowadzący |
| PIN | nikt (sprawdza go sama baza) | jednorazowo przy tworzeniu gry |

Zespół nie może więc podejrzeć danych innych zespołów, nawet przez narzędzia deweloperskie przeglądarki.

## Najczęstsze problemy

| Objaw | Rozwiązanie |
|---|---|
| „Brak konfiguracji Firebase” | Uzupełnij `app/js/firebase-config.js` (krok 4) i opublikuj ponownie. |
| „Włącz logowanie anonimowe…” | Krok 2. |
| „Brak uprawnień” przy tworzeniu gry | Reguły nie zostały opublikowane (krok 3.4) albo brak `databaseURL`. |
| Wieczne „łączenie…” | Zły `databaseURL` (musi być identyczny jak w zakładce Data) albo sieć blokuje Firebase – spróbuj z hotspota telefonu. |
| Zmiany w kodzie nie widać na telefonie | Odśwież stronę z czyszczeniem pamięci podręcznej lub otwórz w trybie incognito. |
| Zespół „zgubił” rolę (nowy telefon) | Panel prowadzącego → wiersz zespołu → **Zwolnij rolę**, potem zespół wybiera ją na nowym urządzeniu. |

## Po zajęciach

Pobierzcie z panelu prowadzącego CSV i PNG (sekcja „Wyniki, wykresy i eksport”). Dane gry można potem usunąć
w konsoli: Realtime Database → Data → najedź na `games` → ikona kosza.
