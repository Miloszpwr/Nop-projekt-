# Scenariusz zajęć (90 min) i checklista testu generalnego (10 stycznia)

## 1. Podział ról w 6-osobowym zespole prowadzących

| Kto | Rola | Zadania |
|---|---|---|
| **P1 – kierownik projektu** | Moderator | Otwiera i zamyka zajęcia, pilnuje harmonogramu, decyduje o końcu gry (przycisk „Zakończ grę”), prowadzi omówienie wykresów. |
| **P2** | Tłumaczący zasady | Wykład o zasadach (slajdy + schemat sieci 1-2-4), odpowiada na pytania przed startem; w trakcie gry – opiekun zespołów (jak P5). |
| **P3** | Operator panelu | Laptop z panelem prowadzącego (`host.html`): start gry, zegar, „Zatwierdź rundę teraz”, cofanie rundy. Jedyna osoba, która klika przyciski sterujące. |
| **P4** | Operator zapasowy + rzutnik | Drugi laptop zalogowany do tego samego pokoju („Wróć do gry” + PIN) w **trybie projektora** (kod pokoju, tydzień, zegar). Gdy laptop P3 padnie – przejmuje sterowanie. Wpisuje zamówienia za zespoły, którym padł telefon, i zwalnia role. |
| **P5** | Strażnik izolacji – sala A | Pilnuje 3–4 zespołów: zero rozmów między zespołami, ekrany tylko dla własnego zespołu, pomoc techniczna (Wi-Fi, odświeżanie strony). |
| **P6** | Strażnik izolacji – sala B + dokumentalista | Jak P5 dla pozostałych zespołów; po grze pobiera CSV i PNG, robi zdjęcia do pracy pisemnej. |

**Ustawienie sali:** zespoły jak najdalej od siebie, plecami do siebie, kartka z nazwą roli na stoliku.
Browar i Hurtownie nie mogą siedzieć obok „swoich” sklepów.

## 2. Harmonogram 90 minut

| Czas | Co się dzieje | Kto |
|---|---|---|
| **−30 min** (przed zajęciami) | Laptopy P3/P4 podłączone, rzutnik działa, **Nowa gra**, sprawdzenie ustawień, wydruk/QR z linkiem. Test: jeden telefon dołącza i wylogowuje się („Wyloguj z tej roli”). | P3, P4 |
| **0:00–0:05** | Wejście, podział na 7 zespołów (po ~3 osoby), losowanie ról, rozsadzenie. | P1, P5, P6 |
| **0:05–0:17** | Zasady gry (12 min): cel (najwyższa proporcja zysk/koszt), schemat sieci, kolejność rundy, opóźnienia (zamówienie 1 tydzień + transport 2 tygodnie; Browar: produkcja 2 tygodnie bez opóźnienia informacyjnego), punktacja (+3 / −0,5 / −1), podział proporcjonalny przy brakach, **zakaz komunikacji**. Nie mówimy, ile tygodni potrwa gra. | P2 |
| **0:17–0:22** | Logowanie: każdy zespół skanuje QR, wybiera rolę. P3 sprawdza w panelu, że 7 zespołów jest „● online”. Pytania. | P3, P5, P6 |
| **0:22–1:17** | **Gra – ok. 55 minut.** Rundy po 3:00 (zwykle krócej – runda zamyka się sama, gdy wszystkie 7 zespołów zatwierdzi). Plan: 18–20 tygodni. | P3 steruje, P5/P6 pilnują |
| **~1:15** | P1 decyduje o końcu (gracze nie znają liczby rund). P3: **„Zakończ grę i pokaż wyniki”**. | P1, P3 |
| **1:17–1:30** | Ranking i omówienie wykresów na rzutniku (rozwiń „Wyniki, wykresy i eksport”; tryb projektora pokazuje wtedy wyniki). Ogłoszenie zwycięzcy. | P1 (+ P2) |
| **po zajęciach** | Eksport: „Ranking CSV”, „Historia rund CSV”, „Wykres 1 PNG”, „Wykres 2 PNG” (najlepiej w obu trybach wykresu). | P6 |

**Tempo:** jeśli po 30 minutach gry jesteście przed tygodniem 9 – skróćcie czas rundy w panelu (np. 120 s).
Szczyt popytu (12 beczek) wypada w tygodniu 8 – gra musi trwać co najmniej ~14–15 tygodni, żeby było widać efekt byczego bicza i „zalewanie” magazynów.

## 3. Omówienie wyników (13 min) – o czym mówić

1. **Ranking** – kto wygrał i dlaczego (najczęściej zespół, który nie panikował i trzymał umiarkowany zapas).
2. **Wykres 1 (tryb „suma na szczebel”)** – popyt klientów był prawie stały (4 → skok do 12 w tygodniu 8 → powrót do 4),
   a zamówienia rosły z każdym szczeblem w górę łańcucha: Sklepy < Hurtownie < Browar. To jest **efekt byczego bicza**.
3. **Wykres 2 (zapas netto)** – najpierw braki (wartości ujemne), potem zalanie magazynów towarem, który był zamówiony „na zapas”.
4. **Przyczyny:** opóźnienia (3 tygodnie od zamówienia do dostawy), brak informacji o rzeczywistym popycie,
   ignorowanie tego, co już jest w drodze („Zamówione, a jeszcze nieotrzymane”), reakcja na zaległości odbiorców jak na wzrost popytu,
   podział proporcjonalny (zamawiasz więcej, żeby dostać większą część).
5. **Pytania do sali:** „Co myśleliście w tygodniu 9–10?”, „Czy pamiętaliście, ile macie w drodze?”, „Co by pomogło?”
   (wspólna informacja o popycie, krótsze opóźnienia, mniejsze i stabilniejsze zamówienia).
6. Jeśli pole „Zamówione, a jeszcze nieotrzymane” było **wyłączone** – zapytajcie, kto liczył to sam z notatek.

---

## 4. Checklista testu generalnego – 10 stycznia

Potrzebne: 2 laptopy (P3, P4) + co najmniej 7 telefonów (w tym iPhone i Android) + rzutnik, w tej samej sali/sieci, co 11 stycznia.
Zaznaczajcie ✅ / ❌ i notujcie problemy.

### A. Przygotowanie
- [ ] Aplikacja opublikowana, `host.html` i `index.html` otwierają się z telefonu przez **sieć uczelnianą** (eduroam) i przez hotspot (plan B).
- [ ] Panel pokazuje „● połączono”, **brak** żółtego znacznika „TRYB DEMO”.
- [ ] „Nowa gra” z PIN-em 6–8 cyfr → widać kod pokoju i link. QR z linkiem działa.
- [ ] Drugi laptop: „Wróć do gry” z kodem i **złym** PIN-em → odmowa; z dobrym → wchodzi do panelu.
- [ ] `tests/engine-test.html` → „WYNIK: … PASS, 0 FAIL” (lokalnie przez `python -m http.server`).

### B. Logowanie i role
- [ ] 7 telefonów zajmuje 7 ról; w panelu wszystkie „● online”.
- [ ] Ósmy telefon: wszystkie role „zajęta”, nie da się ich kliknąć.
- [ ] Gracz **odświeża stronę** → wraca do swojej roli bez ponownego wybierania.
- [ ] Gracz **zamyka przeglądarkę** i otwiera link ponownie → wraca do roli.
- [ ] Gracz wyłącza Wi-Fi na 30 s → w panelu „● offline”, u gracza „● brak połączenia”; po włączeniu wszystko wraca, zamówienie można złożyć.
- [ ] Prowadzący „Zwolnij rolę” → telefon zespołu wraca do ekranu wyboru; rolę zajmuje **inny** telefon.

### C. Ustawienia (przed startem)
- [ ] Zmiana tablicy popytu i opóźnień → „Zapisz ustawienia” → po odświeżeniu panelu wartości zostały.
- [ ] „Przywróć domyślne” → popyt `4, 4, 4, 6, 6, 4, 8, 12, 8, 8, 8, 8, 4 …` (25 tygodni), L_info 1, L_transport 2, L_produkcja 2.
- [ ] Po starcie gry pola ustawień są zablokowane.

### D. Scenariusz kontrolny matematyki (ustawienia domyślne, pole „Zamówione…” WŁĄCZONE)
Start gry. **Tydzień 1** – sprawdźcie stany początkowe:
- [ ] Sklepy: zapas **12**, dostawy w drodze 4 i 4 (pole „Zamówione, a jeszcze nieotrzymane” = **8**).
- [ ] Hurtownie: zapas **24**, „Zamówione…” = **16**. Browar: zapas **48**, produkcja w toku 16, „Zamówione…” = **16**.
- [ ] Na żadnym ekranie gracza nie widać łącznej liczby tygodni.

W tygodniu 1 zatwierdzają **tylko**: Sklep 1 = **40**, Sklep 2 = **10**, Hurtownia 1 = **60**, Hurtownia 2 = **20**, Browar = **100**
(pozostali nic – mają auto-zamówienie). P3: **„Zatwierdź rundę teraz”**.

**Tydzień 2** – Hurtownia 1 (podział proporcjonalny przy braku):
- [ ] Odebrana dostawa **8**, nowe zamówienia **50** (Sklep 1: 40 · Sklep 2: 10).
- [ ] Wysłano **32** (Sklep 1: **26** · Sklep 2: **6**) – bo round(32·40/50) = 26.
- [ ] Zapas **0**, zaległości **18** (Sklep 1: **14** · Sklep 2: **4**).

**Tydzień 2** – Browar (podział proporcjonalny + brak opóźnienia informacyjnego):
- [ ] Odebrana dostawa **16** (stara produkcja), nowe zamówienia **80** (Hurtownia 1: 60 · Hurtownia 2: 20).
- [ ] Wysłano **64** (Hurtownia 1: **48** · Hurtownia 2: **16**), zapas **0**, zaległości **16** (12 · 4).
- [ ] Produkcja w toku: za 1 rundę **100** beczek. Etykieta zamówienia: „gotowe za 2 rundy”.

**Tydzień 2** – pozostałe:
- [ ] Sklep 1: „Zamówione, a jeszcze nieotrzymane” = **44** (4 + 26 w drodze + 14 zaległości hurtowni).
- [ ] Zespoły bez decyzji (np. Sklep 3): w „Historii tygodni” przy tygodniu 1 widać „4*” (auto-zamówienie = poprzednie zamówienie).

Zamknijcie tydzień 2 („Zatwierdź rundę teraz”). **Tydzień 3:**
- [ ] Browar: odebrana dostawa **100** – produkcja zlecona w tygodniu 1 dotarła po 2 rundach (bez dodatkowego tygodnia na informację).
- [ ] Porównanie: zamówienie Hurtowni z tygodnia 1 dotarło do Browaru w tygodniu 2 (opóźnienie informacyjne 1 runda), a wysłany towar dotrze do Hurtowni w tygodniu 4 (transport 2 rundy).

### E. Zegar i zamykanie rund
- [ ] Zegar odlicza 3:00 jednocześnie w panelu i na telefonach (różnica ≤ 1–2 s).
- [ ] Pauza / Start / Reset działają, telefony pokazują „pauza”.
- [ ] Wszystkie 7 zespołów zatwierdza → po ok. 3 s runda zamyka się sama.
- [ ] Czas mija → runda zamyka się sama; brakujący zespół dostaje auto-zamówienie (*).
- [ ] Zespół zmienia zamówienie przed końcem rundy → liczy się ostatnia wartość.
- [ ] Wyłączenie obu checkboxów automatyki → runda czeka na „Zatwierdź rundę teraz”.
- [ ] Zmiana czasu rundy na 120 s → kolejna runda trwa 2:00.

### F. Funkcje awaryjne
- [ ] „Wpisz” zamówienie za zespół w panelu → zespół widzi „✔ Zatwierdzono: X”.
- [ ] „Cofnij ostatnią rundę” → wszyscy wracają do poprzedniego tygodnia, historia bez ostatniego wiersza, zegar zatrzymany.
- [ ] Zamknięcie karty z panelem P3 w trakcie gry → P4 („Wróć do gry”) przejmuje sterowanie, gra trwa dalej.
- [ ] Dwa otwarte panele naraz → runda zamyka się **raz** (numer tygodnia rośnie o 1, nie o 2).

### G. Przełącznik „Zamówione, a jeszcze nieotrzymane”
- [ ] Nowa gra z polem **wyłączonym** → pole całkowicie niewidoczne u wszystkich zespołów.
- [ ] Nowa gra z polem **włączonym** → pole widoczne (wartości jak w sekcji D).

### H. Koniec gry, wyniki, eksport
- [ ] „Zakończ grę i pokaż wyniki” → na telefonach ranking i „Wasze miejsce: X z 7”.
- [ ] Ranking posortowany malejąco wg Zysk/Koszt; kolumny: zysk, koszt magazynowania, koszt braków, koszt całkowity, proporcja.
- [ ] Wykres 1 (zamówienia + przerywana linia popytu) i Wykres 2 (zapas netto) – oba tryby: „suma na szczebel” i „każdy zespół osobno”.
- [ ] Tryb projektora po zakończeniu gry pokazuje wyniki i wykresy.
- [ ] „Ranking CSV” i „Historia rund CSV” otwierają się poprawnie w Excelu (polskie znaki, kolumny rozdzielone, przecinek dziesiętny).
- [ ] „Wykres 1 PNG” i „Wykres 2 PNG” – białe tło, czytelne w dokumencie Word.
- [ ] „Wznów grę” → gra wraca do trwającego tygodnia (na wypadek przypadkowego kliknięcia).

### I. Urządzenia i obciążenie
- [ ] iPhone (Safari), Android (Chrome), laptop (Chrome/Edge/Firefox) – pulpit czytelny, pole zamówienia i przycisk widoczne bez przewijania w bok.
- [ ] Pełna próba 7 telefonów × min. 5 rund bez błędów.
- [ ] Telefony nie wygaszają ekranu zbyt szybko (poproście graczy, by trzymali ekran włączony) – po wybudzeniu strona sama się odświeża z bazy.

### J. Dzień zajęć – ostatnie 10 minut przed startem
- [ ] **Nowa gra** (nie używajcie pokoju z testu), ustawienia sprawdzone, pole „Zamówione…” ustawione zgodnie z decyzją.
- [ ] Link/QR na rzutniku, PIN zna tylko zespół prowadzących.
- [ ] Ładowarki do laptopów, hotspot w telefonie jako plan B.
