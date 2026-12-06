// Arhivă completă: Ingineria Programării (89 grile, 5 capitole)
// Salvată la eliminarea temporară din aplicația activă (Java-only).
export const INGINERIA_PROGRAMARII_SUBJECT = {
  "key": "ip",
  "name": "Ingineria Programării",
  "shortName": "IP",
  "icon": "layers",
  "accent": "#BF5AF2",
  "summary": "Modele de dezvoltare, UML, Șabloane de proiectare, Arhitectură & SOA, Redundanță",
  "examDefaultCount": 20,
  "counts": [
    20,
    40,
    89
  ],
  "categoryOrder": [
    "Paradigme & Modele de Dezvoltare IP",
    "UML & Modelare Obiectuală",
    "Șabloane de proiectare (Design Patterns)",
    "Arhitectură Software & SOA",
    "Calitate, Testare & Redundanță"
  ],
  "questions": [
    {
      "id": 1,
      "source": "Chestionar IP #1",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Prototipizarea este o paradigmă a IP care se referă la:",
      "code": null,
      "options": [
        "Construirea unui prototip al programului şi modificarea acestuia",
        "Dezvoltarea rapidă a unui model simplificat al programului, interacțiunea cu clientul şi adăugarea ulterioară a funcţiilor omise",
        "Construirea aplicaţiilor prin metoda top-down",
        "Proiectarea folosind descrieri-tip (prototipuri) ale modulelor de program disponibile"
      ],
      "correct": 1,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 2,
      "source": "Chestionar IP #2",
      "category": "UML & Modelare Obiectuală",
      "enunt": "Implementarea asociațiilor se poate realiza prin:",
      "code": null,
      "options": [
        "Mesaje pentru asociaţiile „1 la 1\" şi prin liste înlănţuite şi iteratori pentru asociaţiile „1 la mai mulţi\"",
        "Pentru asociaţii „1 la 1\" cu pointeri, referinţe sau declaraţii inline de clase, iar asociaţiile „1 la mai mulţi\" se implementează de multe ori cu pattern „container\"",
        "Includerea unor obiecte de tipul claselor asociate"
      ],
      "correct": 1,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 3,
      "source": "Chestionar IP #3",
      "category": "Calitate, Testare & Redundanță",
      "enunt": "Redundanța dinamică pentru măsurarea poziției poate fi implementată:",
      "code": null,
      "options": [
        "Poziţia este citită dinamic de două secvenţe software distincte şi o altă secvenţă compară rezultatele; dacă diferă, eroare",
        "Poziția este citită dinamic de trei module software distincte și o altă secvență compară rezultatele; rezultatul corect e dat de votul majoritar",
        "O secvenţă apelată după măsurare verifică dacă modificarea poziţiei este plauzibilă în raport cu dinamica mecanică"
      ],
      "correct": 1,
      "explanation": "Indiciu: Cheie Moodle (Vot majoritar 3 module)"
    },
    {
      "id": 4,
      "source": "Chestionar IP #4",
      "category": "Arhitectură Software & SOA",
      "enunt": "Dezvoltarea iterativă furnizează clientului o versiune care:",
      "code": null,
      "options": [
        "Conţine de la început toate funcţiile, iar cu fiecare versiune nouă acestea sunt perfecţionate și performanțele îmbunătăţite",
        "Conţine de la început un set restrâns de funcţionalităţi şi cu fiecare versiune nouă se adaugă altele noi",
        "Permite instruirea clientului şi adăugare de funcţii noi"
      ],
      "correct": 0,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 5,
      "source": "Chestionar IP #5",
      "category": "Șabloane de proiectare (Design Patterns)",
      "enunt": "Când, în şablonul Observer, serverul primește un apel subscribe:",
      "code": null,
      "options": [
        "Creează un obiect de tip ConcreteObserver care adaugă stocarea locală în atributele dorite",
        "Creează un obiect NotificationHandle care include adresa obiectului",
        "Apelează periodic o metodă Gimme() de interogare directă a valorii urmărite"
      ],
      "correct": 1,
      "explanation": "Indiciu: Confirmat curs (NotificationHandle)"
    },
    {
      "id": 6,
      "source": "Chestionar IP #6",
      "category": "Calitate, Testare & Redundanță",
      "enunt": "Modelul de dezvoltare în spirală presupune:",
      "code": null,
      "options": [
        "O abordare euristică validată prin metode euristice şi soluţia este dezvoltată în continuare în spirală",
        "Abordare iterativă în care, la fiecare iterație, analiza riscurilor compară alternativele din punct de vedere al cerințelor și constrângerilor, iar prototipizarea verifică fezabilitatea înainte de alegere",
        "Abordare iterativă în care analiza riscurilor cântăreşte diferitele alternative din punct de vedere al validării prin testare"
      ],
      "correct": 1,
      "explanation": "Indiciu: Confirmat curs (Analiză riscuri + prototipizare)"
    },
    {
      "id": 7,
      "source": "Chestionar IP #7",
      "category": "Calitate, Testare & Redundanță",
      "enunt": "Metoda de dezvoltare software Cleanroom este bazată pe:",
      "code": null,
      "options": [
        "Metode orientate pe obiecte",
        "Metode euristice",
        "Metode formale",
        "Metode stohastice"
      ],
      "correct": 2,
      "explanation": "Indiciu: Metode formale (matematice)"
    },
    {
      "id": 8,
      "source": "Chestionar IP #8",
      "category": "UML & Modelare Obiectuală",
      "enunt": "În UML, conectarea modelului de obiecte cu modelul cazurilor de utilizare se realizează prin aceea că:",
      "code": null,
      "options": [
        "Fiecare caz de utilizare va fi realizat de un set de obiecte care lucrează împreună",
        "Fiecare model de obiecte este realizat de un set de cazuri de utilizare",
        "Fiecare caz de utilizare corespunde câte unui obiect"
      ],
      "correct": 0,
      "explanation": "Indiciu: Caz de utilizare realizat de obiecte ce colaborează"
    },
    {
      "id": 9,
      "source": "Chestionar IP #9",
      "category": "Șabloane de proiectare (Design Patterns)",
      "enunt": "Şablonul Factory:",
      "code": null,
      "options": [
        "Oferă o interfaţă unificată pentru un set de interfeţe dintr-un subsistem",
        "Defineşte o interfață pentru crearea unui obiect, dar lasă subclasele să decidă ce clasă trebuie instanțiată",
        "Oferă un surogat local al unui obiect"
      ],
      "correct": 1,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 10,
      "source": "Chestionar IP #10",
      "category": "Arhitectură Software & SOA",
      "enunt": "Uzual, Service Oriented Architecture (SOA) se bazează pe:",
      "code": null,
      "options": [
        "Standarde de acces SOAP (şi REST); interfeţele descrise prin WSDL pentru înregistrare/căutare în UDDI; transportul informației în format XML",
        "Standarde XML, interfeţe WSDL căutate în depozite UDDI, transport prin SOAP",
        "Standarde SOAP şi REST, interfeţe descrise în XML, dezvoltare Studio.NET sau JAVA"
      ],
      "correct": 0,
      "explanation": "Indiciu: SOAP/REST + WSDL + UDDI + XML"
    },
    {
      "id": 11,
      "source": "Chestionar IP #11",
      "category": "Arhitectură Software & SOA",
      "enunt": "Erori restante (plantat cu 26 erori; detectate 10 plantate + 5 reale) câte mai sunt nedetectate?",
      "code": null,
      "options": [
        "12",
        "8",
        "6"
      ],
      "correct": 1,
      "explanation": "Indiciu: Calcul: 10/26 = 5/TotalReale => Total=13; 13-5=8"
    },
    {
      "id": 12,
      "source": "Chestionar IP #12",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Nivelurile cerințelor software sunt:",
      "code": null,
      "options": [
        "De business, utilizator, funcţionale",
        "De business, de proiectare, de testare",
        "De sistem, de program, de modul"
      ],
      "correct": 0,
      "explanation": "Indiciu: Business -> Utilizator -> Funcționale"
    },
    {
      "id": 13,
      "source": "Chestionar IP #13",
      "category": "Arhitectură Software & SOA",
      "enunt": "În cadrul testelor de acceptanță:",
      "code": null,
      "options": [
        "Sistemul este testat dacă funcţiile sunt implementate după instalarea softului",
        "Sistemul este testat conform descrierii cerințelor clientului",
        "Aplicaţia este comparată cu lista cerinţelor software şi hardware"
      ],
      "correct": 1,
      "explanation": "Indiciu: Conform cerințelor clientului"
    },
    {
      "id": 14,
      "source": "Chestionar IP #14",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Regulatorul numeric din sistemul descris este:",
      "code": null,
      "options": [
        "Un calcul care se efectuează în buclă infinită, furnizând comanda",
        "Un microprocesor care comandă rotaţia antenei",
        "Un calcul care se efectuează periodic, furnizând o comandă către sistemul de poziționare pe baza intrării de poziție și a unei prescrieri"
      ],
      "correct": 2,
      "explanation": "Indiciu: Calcul periodic"
    },
    {
      "id": 15,
      "source": "Chestionar IP #15",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Documentația software de proiectare este necesară (printre altele) pentru:",
      "code": null,
      "options": [
        "Elaborarea unui prototip",
        "Prezentarea produsului",
        "Prezentarea produsului şi relaţiile cu clienţii",
        "Activitatea de asistenţă tehnică și refolosire software"
      ],
      "correct": 3,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 16,
      "source": "Chestionar IP #16",
      "category": "UML & Modelare Obiectuală",
      "enunt": "În UML, o operație este:",
      "code": null,
      "options": [
        "Specificarea unui mesaj",
        "Descrierea unei secvenţe de apeluri de metode",
        "Specificarea unui comportament"
      ],
      "correct": 2,
      "explanation": "Indiciu: Specificarea unui comportament"
    },
    {
      "id": 17,
      "source": "Chestionar IP #17",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Sistemele de conducere de proces – particularități:",
      "code": null,
      "options": [
        "Prezența interfețelor de proces, memorii statice, watch-dog, eventual mai multe procesoare, modularitate, toleranță la defectare, fiabilitate foarte bună, SO în timp real, uneori lipsesc interfețele standard de vizualizare, funcţionare în condiţii grele",
        "Proiectare cu redundanţă statică sau dinamică, microcontrollere speciale, interfeţe grafice desktop",
        "Comunicare daisy-chain, sisteme de operare UNIX sau Linux exclusive, medii de dezvoltare Office"
      ],
      "correct": 0,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 18,
      "source": "Chestionar IP #18",
      "category": "Arhitectură Software & SOA",
      "enunt": "În şedinţele de analiză cu clientul, ascultăm doleanțele mai mult de:",
      "code": null,
      "options": [
        "Un sfert din timpul alocat",
        "Patru cincimi din timp",
        "Cel puțin jumătate din timp"
      ],
      "correct": 2,
      "explanation": "Indiciu: Cheie Moodle: Cel puțin jumătate"
    },
    {
      "id": 19,
      "source": "Chestionar IP #19",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Un proces de descărcare (charge-out) într-un sistem de gestiune a configuraţiilor realizează:",
      "code": null,
      "options": [
        "Copierea unui modul din depozit în spaţiul de lucru şi ştergerea lui din depozit",
        "Copierea unui modul din depozitul de bază în spațiul de lucru al programatorului şi apoi blocarea accesului (lock), astfel încât nimeni altcineva să nu mai poată face un alt charge-out",
        "Crearea unei noi revizii şi deblocarea accesului pentru ceilalţi programatori"
      ],
      "correct": 1,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 20,
      "source": "Chestionar IP #20",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Tipurile de informații furnizate de clienți (în analiza software) sunt:",
      "code": null,
      "options": [
        "Cerinţe de business, scenarii, restricţii hardware, cerinţe funcţionale, structuri de date",
        "Specificaţii, sugestii de arhitectură, structuri de date, funcţii, UI",
        "Cerinţe de business, scenarii de business, reguli de business, cerinţe funcţionale, atribute de calitate, constrângeri externe, structuri de date, sugestii pentru posibile soluţii"
      ],
      "correct": 2,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 21,
      "source": "Chestionar IP #21",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Sistemele de operare dedicate folosesc pentru comunicarea între taskuri:",
      "code": null,
      "options": [
        "Cutii poştale şi semafoare",
        "Mesaje şi variabile comune",
        "Mesaje",
        "Zone tampon şi conducte"
      ],
      "correct": 1,
      "explanation": "Indiciu: Mesaje și variabile comune"
    },
    {
      "id": 22,
      "source": "Chestionar IP #22",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Inspecția codului:",
      "code": null,
      "options": [
        "Se folosește la testele de modul; proces formal cu echipă desemnată, studiu prealabil, listă de obiective şi şedinţă de analiză; se verifică inclusiv corectitudinea algoritmilor, performanțele, interfețele etc.",
        "Se foloseşte la testele de modul; analiză de colegii din echipa de testare, condusă de proiectanţi (walkthrough)",
        "Testare la acceptanţă efectuată direct de client pe codul sursă"
      ],
      "correct": 0,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 23,
      "source": "Chestionar IP #23",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Un sistem Delta de stocare de versiuni:",
      "code": null,
      "options": [
        "Reprezintă versiunile prin compilare condiţionată într-o singură copie de fişier",
        "Memorează o singură versiune completă şi le reprezintă pe celelalte prin reținerea diferenţelor de la una la alta",
        "Cuprinde convenţiile de nume ale fişierelor din depozitul comun"
      ],
      "correct": 1,
      "explanation": "Indiciu: O versiune completă + diferențe"
    },
    {
      "id": 24,
      "source": "Chestionar IP #24",
      "category": "Șabloane de proiectare (Design Patterns)",
      "enunt": "Şablonul Smart Pointer permite utilizarea în siguranță a pointerilor prin:",
      "code": null,
      "options": [
        "Contorizarea numărului de instanţieri şi verificarea valorii NULL",
        "Utilizarea constructorilor (pointeri inițializați cu NULL sau spre obiecte valide); destructori care determină dacă memoria eliberată nu mai e necesară; detectarea că obiectul nu mai există și refuzarea accesului prin pointer",
        "Folosirea operatorilor new şi delete redefiniţi de utilizator"
      ],
      "correct": 1,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 25,
      "source": "Chestionar IP #25",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Pentru identificarea cazurilor de utilizare, analistul întreabă:",
      "code": null,
      "options": [
        "Care sunt actorii? Care sunt mesajele pe care le transmit?",
        "Care este rolul componentelor hardware în sistem?",
        "Care sunt funcțiile primare ale sistemului? Care sunt cele secundare? De ce a fost construit sistemul? Ce înlocuiește și de ce?"
      ],
      "correct": 2,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 26,
      "source": "Chestionar IP #26",
      "category": "Șabloane de proiectare (Design Patterns)",
      "enunt": "Soluţia pentru şablonul Real-Time Observer constă în aceea că:",
      "code": null,
      "options": [
        "Un singur obiect (Server) furnizează automat date pentru clienții săi (Observers) care s-au înregistrat în prealabil cu Subscribe(); sunt clase abstracte cu derivate (Concrete Server şi Concrete Observer)",
        "Un singur obiect Server creează un surogat local (proxy) pentru decuplarea firelor de execuţie",
        "Serverul furnizează la cerere episodică date pentru observatorii conectaţi cu Attach()"
      ],
      "correct": 0,
      "explanation": "Indiciu: Server unic, observatori abonați"
    },
    {
      "id": 27,
      "source": "Chestionar IP #27",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Middleware este:",
      "code": null,
      "options": [
        "Software care rulează exclusiv pe nivelul de mijloc în arhitecturi three-tier",
        "Un software de conectivitate care constă dintr-un set de servicii ce permit rularea proceselor multiple pe una sau mai multe mașini în vederea interacțiunii de-a lungul unei rețele",
        "Un set de instrumente proxy pentru interfeţe grafice utilizator"
      ],
      "correct": 1,
      "explanation": "Indiciu: Software de conectivitate (rețea)"
    },
    {
      "id": 28,
      "source": "Chestionar IP #28",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "O stare este:",
      "code": null,
      "options": [
        "O descriere constructivă de descompunere a comportamentului",
        "O condiție de existență a unui clasificator (clasă sau caz de utilizare) care persistă o perioadă semnificativă de timp și poate fi distinsă de alte condiții similare de existenţă",
        "O descriere a comportamentului la intrare/ieşire/persistenţă"
      ],
      "correct": 1,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 29,
      "source": "Chestionar IP #29",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Principiile ingineriei programării se referă la:",
      "code": null,
      "options": [
        "Modelele folosite în procesul de proiectare",
        "Destinaţia activităţii de programare",
        "Modalităţile de atingere a obiectivelor ingineriei programării",
        "Scopurile finale ale programării"
      ],
      "correct": 2,
      "explanation": "Indiciu: Modalitățile de atingere a obiectivelor"
    },
    {
      "id": 30,
      "source": "Chestionar IP #30",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Dezvoltarea agilă „uzuală\" - principii călăuzitoare:",
      "code": null,
      "options": [
        "Software-ul se livrează frecvent (săptămânal), chiar şi schimbări târzii sunt acceptate, cooperare apropiată cu clientul (dacă se poate, zilnică), comunicare față în față, echipă auto-organizată",
        "Software-ul se livrează la 2 luni, schimbări după 2 săptămâni nu se acceptă, comunicare prin e-mail",
        "Livrare incrementală ghidată strict de specificaţii formale şi testare statistică Cleanroom"
      ],
      "correct": 0,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 31,
      "source": "Chestionar IP #31",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Într-un sistem de conducere de proces interacționează componentele:",
      "code": null,
      "options": [
        "Interfeţe, reglare, calcul, software",
        "Programe, calculatoare, manuale",
        "Echipamente, software, proceduri de operare, operator uman",
        "Software, hardware"
      ],
      "correct": 2,
      "explanation": "Indiciu: Echipamente, software, proceduri, operator uman"
    },
    {
      "id": 32,
      "source": "Chestionar IP #32",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Agregarea este:",
      "code": null,
      "options": [
        "Un tip special de asociere care implică proprietatea logică sau fizică",
        "O relaţie de tip clasă părinte / clasă descendent",
        "O formă tare de compoziţie cu responsabilitate exclusivă a clasei compozite"
      ],
      "correct": 0,
      "explanation": "Indiciu: Asociere cu proprietate logică/fizică"
    },
    {
      "id": 33,
      "source": "Chestionar IP #33",
      "category": "Șabloane de proiectare (Design Patterns)",
      "enunt": "Un şablon (pattern):",
      "code": null,
      "options": [
        "Abstractizează o structură comună bazată pe o sursă unică de date ca server",
        "Abstractizează structuri comune prin clase abstracte şi moşteniri multiple",
        "Abstractizează şi identifică aspectele cheie ale unei structuri comune de proiectare, ceea ce o face utilă pentru crearea unui design OO reutilizabil"
      ],
      "correct": 2,
      "explanation": "Indiciu: Structură comună, design OO reutilizabil"
    },
    {
      "id": 34,
      "source": "Chestionar IP #34",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Obiectivele ingineriei programării sunt (câteva dintre ele):",
      "code": null,
      "options": [
        "Modularitatea, abstractizarea, ascunderea, eficienţa, fiabilitatea, perceptibilitatea, confirmabilitatea",
        "Adaptabilitatea (flexibilitatea), eficienţa, fiabilitatea, perceptibilitatea",
        "Adaptabilitatea, eficienţa, modularitatea, confirmabilitatea",
        "Modularitatea, confirmabilitatea, adaptabilitatea, eficienţa"
      ],
      "correct": 1,
      "explanation": "Indiciu: Cele 4 obiective (varianta cu 7 reprezintă principiile)"
    },
    {
      "id": 35,
      "source": "Chestionar IP #35",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Modularitatea înseamnă:",
      "code": null,
      "options": [
        "Stabilirea unor ierarhii în program",
        "Delimitarea unor secvenţe de program",
        "Stabilirea riguroasă a intrărilor şi ieşirilor",
        "Delimitarea unor secvențe de program, cu intrări şi ieşiri bine precizate, între care se stabilesc relații ierarhice sau de colaborare"
      ],
      "correct": 3,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 36,
      "source": "Chestionar IP #36",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Noţiunea de timp real implică:",
      "code": null,
      "options": [
        "Proprietatea sistemului de a reacționa la schimbări în proces într-un timp mai mic decât o limită prestabilită",
        "Proprietatea de a reacţiona în condiţii reale",
        "Timp minim absolut de reacţie",
        "Reacţia sistemului în condiţii precizate"
      ],
      "correct": 0,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 37,
      "source": "Chestionar IP #37",
      "category": "Calitate, Testare & Redundanță",
      "enunt": "Redundanța dinamică se implementează prin:",
      "code": null,
      "options": [
        "Efectuarea unor teste de acceptanţă şi rularea obligatorie a unei versiuni alternative",
        "Testarea stării taskurilor de sistem",
        "Efectuarea unor teste de acceptanţă şi eventuala rulare a unei versiuni alternative",
        "Dublarea unei funcţii de procesare"
      ],
      "correct": 2,
      "explanation": "Indiciu: CEL MAI LUNG (eventuala rulare)"
    },
    {
      "id": 38,
      "source": "Chestionar IP #38",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Ce sunt regulile euristice de proiectare?",
      "code": null,
      "options": [
        "Metodologii ale marilor organizaţii software",
        "Reguli rezultate din teorii euristice",
        "Metode sistematice de proiectare",
        "Reguli rezultate din experiența practică"
      ],
      "correct": 3,
      "explanation": "Indiciu: Experiența practică"
    },
    {
      "id": 39,
      "source": "Chestionar IP #39",
      "category": "UML & Modelare Obiectuală",
      "enunt": "Analiza orientată pe obiecte (OOA) este:",
      "code": null,
      "options": [
        "Analiza problemei pentru generarea diagramelor de clase şi cazuri de utilizare",
        "Crearea unui model OO plecând de la cerințele externe (un model al domeniului problemei)",
        "Crearea unui set de specificaţii OO (model al domeniului soluţiei)"
      ],
      "correct": 1,
      "explanation": "Indiciu: Model al domeniului problemei"
    },
    {
      "id": 40,
      "source": "Chestionar IP #40",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "În depanarea aplicațiilor (în întreţinere), este bine dacă:",
      "code": null,
      "options": [
        "Introducem în meniul aplicaţiei o comandă numită „Lista erorilor înregistrate\"",
        "Avem un log al utilizatorilor, al activităților, al erorilor și al utilizatorilor care au modificat înregistrări în baza de date",
        "Avem acces direct la un simulator de proces"
      ],
      "correct": 1,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 41,
      "source": "Chestionar IP #41",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Câte module de program pot fi subordonate unui modul (reguli euristice)?",
      "code": null,
      "options": [
        "Mai mult de 4",
        "Între 3 şi 6",
        "De obicei între 3-4 şi 7; dacă fan-out este mai mare de 9 sau mai mic de 3-4, este necesară reproiectarea",
        "Maxim 5 şi minim 2"
      ],
      "correct": 2,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 42,
      "source": "Chestionar IP #42",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Problema dublei întrețineri rezultă dacă:",
      "code": null,
      "options": [
        "Mai mulţi proiectanţi au drepturi simultane de modificare asupra aceluiaşi cod sursă",
        "Se mențin copii multiple ale aceluiaşi cod sursă",
        "Doi proiectanţi actualizează simultan şi suprascriu modificările"
      ],
      "correct": 1,
      "explanation": "Indiciu: Se mențin copii multiple"
    },
    {
      "id": 43,
      "source": "Chestionar IP #43",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Ingineria programării se ocupă cu:",
      "code": null,
      "options": [
        "Folosirea instrumentelor software pentru creşterea productivităţii",
        "Aplicarea programării structurate pentru fiabilitatea programelor",
        "Utilizarea într-o manieră disciplinată, sistematică și cu pricepere a unor metode şi instrumente asociate adecvate, având în vedere anumite obiective şi principii de bază",
        "Organizarea corectă a activităţii într-o firmă de software"
      ],
      "correct": 2,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 44,
      "source": "Chestionar IP #44",
      "category": "UML & Modelare Obiectuală",
      "enunt": "Actorii în sistemul din problemă (în accepțiunea UML) sunt:",
      "code": null,
      "options": [
        "Antena, utilizatorul, calculatorul PC",
        "Senzorii, sistemul de acţionare, traductoarele, utilizatorul",
        "Sistemul de acţionare, sistemul de măsură, interfaţa, PC-ul"
      ],
      "correct": 0,
      "explanation": "Indiciu: Antena, utilizatorul, PC-ul"
    },
    {
      "id": 45,
      "source": "Chestionar IP #45",
      "category": "Șabloane de proiectare (Design Patterns)",
      "enunt": "Şablonul Container este o bună soluție pentru cazul:",
      "code": null,
      "options": [
        "Când un obiect are asociere 1-la-mai-mulți și dorim să creştem reutilizabilitatea; clasa de la capătul „1\" gestionează un set de obiecte stocate într-un container",
        "Când devine mai uşoară adăugarea unui vector extensibil prin operaţii primitive",
        "Când un obiect are nevoie de o implementare generică distribuită"
      ],
      "correct": 0,
      "explanation": "Indiciu: Asociere 1-la-mai-mulți"
    },
    {
      "id": 46,
      "source": "Chestionar IP #46",
      "category": "Șabloane de proiectare (Design Patterns)",
      "enunt": "Un şablon Facade oferă:",
      "code": null,
      "options": [
        "Un acces unificat la o colecţie de obiecte prin pointeri",
        "O interfaţă unificată pentru un set de interfeţe dintr-un subsistem",
        "O modalitate de a vizualiza unitar orice obiect dintr-o bază de date"
      ],
      "correct": 1,
      "explanation": "Indiciu: Interfață unificată pentru un subsistem"
    },
    {
      "id": 47,
      "source": "Chestionar IP #47",
      "category": "Arhitectură Software & SOA",
      "enunt": "Documentul de proiectare arhitecturală trebuie să:",
      "code": null,
      "options": [
        "Specifice rolul fiecărei componente, cerințele care i-au fost alocate şi interfaţa de comunicare cu celelalte componente ale sistemului",
        "Descrie rolul fiecărei componente şi cerinţele de memorie şi timp de calcul alocate",
        "Descrie rolul fiecărui programator şi interfaţa cu componentele",
        "Specifice rolul fiecărei funcţii şi interfaţa cu utilizatorul"
      ],
      "correct": 0,
      "explanation": "Indiciu: Rolul fiecărei componente + cerințe alocate"
    },
    {
      "id": 48,
      "source": "Chestionar IP #48",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Obiectivul partenerilor care au definit AUTOSAR este de:",
      "code": null,
      "options": [
        "A crea şi stabili un sistem de operare OSEK-VDX universal",
        "A dezvolta un mediu de dezvoltare şi testare integrat",
        "A crea şi stabili standarde deschise pentru arhitecturile software, ca infrastructură de bază pentru dezvoltarea de software de vehicule, interfeţe utilizator şi de management pentru domeniile auto"
      ],
      "correct": 2,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 49,
      "source": "Chestionar IP #49",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Asocierile sunt:",
      "code": null,
      "options": [
        "Codificate prin existenţa unei clase asociative",
        "Relaţii definite printr-un server şi un pachet de metode",
        "Relaţii care se manifestă la rulare pentru a permite schimb de mesaje între obiecte"
      ],
      "correct": 2,
      "explanation": "Indiciu: Relații manifestate la rulare (mesaje)"
    },
    {
      "id": 50,
      "source": "Chestionar IP #50",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Proiectarea structurată se realizează prin:",
      "code": null,
      "options": [
        "Folosirea proiectării top-down și a unor structuri standard de control al programului: procesare secvenţială, decizie, reunire",
        "Proiectarea îngrijită a programelor pentru o structură clară",
        "Folosirea unor structuri standard de control fără reunire",
        "Proiectarea top-down şi modularizare structurală"
      ],
      "correct": 0,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 51,
      "source": "Chestionar IP #51",
      "category": "Șabloane de proiectare (Design Patterns)",
      "enunt": "Şablonul Observer rezolvă problema:",
      "code": null,
      "options": [
        "În care o singură sursă de informație acţionează ca un server pentru mai mulţi clienţi care trebuie să îşi actualizeze autonom datele când acestea se schimbă",
        "În care un obiect trebuie să afişeze periodic schimbările unui senzor",
        "În care un server furnizează date la cerere din proces"
      ],
      "correct": 0,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 52,
      "source": "Chestionar IP #52",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Caracteristica esențială a modelului în V este:",
      "code": null,
      "options": [
        "Testele de acceptanţă validează cerinţele prin asocierea directă cu specificaţiile",
        "Realizarea unui produs parţial dezvoltat pentru examinarea interfeţelor",
        "Fiecare pas de proiectare este asociat cu pasul corespunzător din etapa de testare (pentru verificarea corectei implementări), prin conlucrarea directă a echipelor; aripa stângă poate fi reexecutată pentru a îmbunătăți cerințele, proiectarea sau codificarea"
      ],
      "correct": 2,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 53,
      "source": "Chestionar IP #53",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Atingerea unui prag fixat pentru încrederea în software este:",
      "code": null,
      "options": [
        "O modalitate de îmbunătăţire a siguranţei",
        "Un criteriu de oprire a testării",
        "Un criteriu de optimizare a proiectării"
      ],
      "correct": 1,
      "explanation": "Indiciu: Criteriu de oprire a testării"
    },
    {
      "id": 54,
      "source": "Chestionar IP #54",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Specificațiile urmăresc:",
      "code": null,
      "options": [
        "Descrierea structurii aplicaţiei şi a comunicării interne între module",
        "Descrierea comunicării dintre aplicația software (văzută ca o cutie neagră) și mediu (mulţimea actorilor entitățile exterioare cu care aplicația interacționează semnificativ)",
        "Descrierea elementelor de arhitectură, a bazei de date şi a interfeţelor utilizator"
      ],
      "correct": 1,
      "explanation": "Indiciu: Cutie neagră + comunicarea cu actorii"
    },
    {
      "id": 55,
      "source": "Chestionar IP #55",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Penetrabilitatea sistemelor de operare este:",
      "code": null,
      "options": [
        "Calitatea sistemelor de operare de a fi uşor de utilizat",
        "Răspândirea şi asimilarea de către dezvoltatorii software",
        "Răspândirea şi asimilarea de către specialişti şi utilizatori"
      ],
      "correct": 2,
      "explanation": "Indiciu: Specialiști și utilizatori"
    },
    {
      "id": 56,
      "source": "Chestionar IP #56",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Obiectivele ingineriei programării stabilesc:",
      "code": null,
      "options": [
        "Modelele de proiectare",
        "Modelele și principiile de proiectare",
        "Principiile care trebuie urmate la proiectare",
        "Dezideratele activităţii de proiectare"
      ],
      "correct": 1,
      "explanation": "Indiciu: Modelele și principiile de proiectare"
    },
    {
      "id": 57,
      "source": "Chestionar IP #57",
      "category": "UML & Modelare Obiectuală",
      "enunt": "Cerinţele funcţionale în UML:",
      "code": null,
      "options": [
        "Sunt codificate prin note text",
        "Sunt reprezentate prin diagrame de stare",
        "Sunt reprezentate direct de cazurile de utilizare"
      ],
      "correct": 2,
      "explanation": "Indiciu: Reprezentate de Use Cases"
    },
    {
      "id": 58,
      "source": "Chestionar IP #58",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Obiectivul primordial al proiectării software este o descriere care permite:",
      "code": null,
      "options": [
        "Delimitarea exactă a muncii în cadrul echipei şi continuarea codificării ca activitate de rutină",
        "Delimitarea muncii prin diagrama Gantt şi DFD",
        "Descrierea exactă a claselor, relaţiilor şi bazelor de date"
      ],
      "correct": 0,
      "explanation": "Indiciu: Delimitare echipă + codificare de rutină"
    },
    {
      "id": 59,
      "source": "Chestionar IP #59",
      "category": "Arhitectură Software & SOA",
      "enunt": "Şabloanele de proiectare la nivel arhitectural se referă la:",
      "code": null,
      "options": [
        "Relaţiile dintre procesoare sau fire de execuție diferite",
        "Comunicarea între obiecte care colaborează",
        "Relaţiile dintre procesoare identice şi diferite"
      ],
      "correct": 0,
      "explanation": "Indiciu: Procesoare sau fire de execuție diferite"
    },
    {
      "id": 60,
      "source": "Chestionar IP #60",
      "category": "UML & Modelare Obiectuală",
      "enunt": "Tipurile de operații în proiectarea orientată pe obiecte sunt:",
      "code": null,
      "options": [
        "Binare, constructor, destructor, primitive",
        "Ortogonale, primitive, compozite, colecţii",
        "Constructor, destructor, modificator, selector, iterator"
      ],
      "correct": 2,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 61,
      "source": "Chestionar IP #61",
      "category": "Calitate, Testare & Redundanță",
      "enunt": "La implementarea redundanței statice apar probleme care trebuie rezolvate:",
      "code": null,
      "options": [
        "Necesitatea votului inexact, consecințele comparării, soluții multiple",
        "Detectarea, localizarea, compensarea erorii şi tratarea defectului",
        "Teste prin replici, time-out, inverse, sume de control"
      ],
      "correct": 0,
      "explanation": "Indiciu: Vot inexact, consecințe comparare, soluții multiple"
    },
    {
      "id": 62,
      "source": "Chestionar IP #62",
      "category": "UML & Modelare Obiectuală",
      "enunt": "În UML, comportamentul continuu este modelat prin:",
      "code": null,
      "options": [
        "Comportament de stare",
        "Nu există posibilități directe de simulare în UML",
        "Un limbaj propriu de simulare (SimUML)"
      ],
      "correct": 1,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 63,
      "source": "Chestionar IP #63",
      "category": "UML & Modelare Obiectuală",
      "enunt": "În UML, mesajul este:",
      "code": null,
      "options": [
        "O abstracție a unei unități de comunicare între un obiect sursă şi unul țintă",
        "Trimiterea unui semnal asincron de la sursă la ţintă",
        "Un simplu apel CallAction de sistem"
      ],
      "correct": 0,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 64,
      "source": "Chestionar IP #64",
      "category": "Șabloane de proiectare (Design Patterns)",
      "enunt": "Şablonul Template Method:",
      "code": null,
      "options": [
        "Defineşte algoritmul într-o operaţie, paşi rezolvaţi în clasa de bază",
        "Defineşte scheletul algoritmului, paşii fiind (re)definiți în subclase",
        "Creează instanţe ale claselor derivate prin metode virtuale pure"
      ],
      "correct": 1,
      "explanation": "Indiciu: Schelet algoritm, pași în subclase"
    },
    {
      "id": 65,
      "source": "Chestionar IP #65",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Relaţiile dintre clase sunt de tipul:",
      "code": null,
      "options": [
        "Parte-întreg, catalog, fizic, mesaj, compoziţie, generalizare",
        "Asociere, agregare, compoziție, generalizare, dependenţă",
        "Colaborare, extensie, specializare, substituţie Liskov"
      ],
      "correct": 1,
      "explanation": "Indiciu: Asociere, agregare, compoziție, generalizare, dependență"
    },
    {
      "id": 66,
      "source": "Chestionar IP #66",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Activitățile de proiectare software cuprind:",
      "code": null,
      "options": [
        "Proiectarea cu DFD, Entitate-Relaţie, diagrame de structură",
        "Proiectarea pe calendar, pe cerinţe, pe documentaţie",
        "Proiectarea arhitecturii, specificare abstractă, proiectarea componentelor şi interfețelor, structurilor de date, algoritmilor"
      ],
      "correct": 2,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 67,
      "source": "Chestionar IP #67",
      "category": "Arhitectură Software & SOA",
      "enunt": "O şedinţă-interviu cu clientul nu va dura mai mult de:",
      "code": null,
      "options": [
        "40 minute",
        "2-3 ore",
        "1 oră"
      ],
      "correct": 1,
      "explanation": "Indiciu: 2-3 ore"
    },
    {
      "id": 68,
      "source": "Chestionar IP #68",
      "category": "Șabloane de proiectare (Design Patterns)",
      "enunt": "În şablonul Singleton, funcția statică getInstance():",
      "code": null,
      "options": [
        "Returnează adresa singurei instanțe sau o creează dacă nu există",
        "Returnează o adresă a unei instanţe oarecare",
        "Returnează instanţa fără posibilitatea de a o instanţia"
      ],
      "correct": 0,
      "explanation": "Indiciu: Returnează sau creează dacă nu există"
    },
    {
      "id": 69,
      "source": "Chestionar IP #69",
      "category": "Șabloane de proiectare (Design Patterns)",
      "enunt": "La un şablon Interface participă:",
      "code": null,
      "options": [
        "Client, Server, List, Interface",
        "Client, Interface, Implementation",
        "Stack, List, Interface"
      ],
      "correct": 1,
      "explanation": "Indiciu: Client, Interface, Implementation"
    },
    {
      "id": 70,
      "source": "Chestionar IP #70",
      "category": "UML & Modelare Obiectuală",
      "enunt": "Un caz de utilizare (Use Case) este:",
      "code": null,
      "options": [
        "Un obiect extern sistemului cu interacţiuni semnificative",
        "Un subsistem structural care realizează o funcţiune",
        "O capabilitate nominalizată a unei entități structurale într-un model"
      ],
      "correct": 2,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 71,
      "source": "Chestionar IP #71",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Adaptabilitatea se referă la:",
      "code": null,
      "options": [
        "Realizarea unor programe adaptate strict unor situaţii concrete",
        "Principiul prin care programul trebuie să fie uşor de rescris",
        "Obiectivul de realizare a unor programe care să poată fi uşor adaptate pentru condiții diferite de funcţionare"
      ],
      "correct": 2,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 72,
      "source": "Chestionar IP #72",
      "category": "UML & Modelare Obiectuală",
      "enunt": "Într-o diagramă MASCOT apar reprezentate entitățile:",
      "code": null,
      "options": [
        "Taskuri şi dispozitive",
        "Taskuri, conducte, cutii poştale, dispozitive, semafoare",
        "Module de program, funcţii, canale, rezervoare",
        "Taskuri (activități), dispozitive, canale, rezervoare"
      ],
      "correct": 3,
      "explanation": "Indiciu: Taskuri, dispozitive, canale, rezervoare"
    },
    {
      "id": 73,
      "source": "Chestionar IP #73",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Etapele de aplicare a metodologiei MASCOT sunt:",
      "code": null,
      "options": [
        "Proiectare generală, proiectare în detaliu, asistenţă tehnică",
        "Proiectare preliminară de ansamblu, proiectare detaliată, implementare şi testare",
        "Specificaţii, programare, mentenanţă"
      ],
      "correct": 1,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 74,
      "source": "Chestionar IP #74",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "De ce sunt necesare taskuri de „luare la cunoştinţă\" într-un sistem de telemecanică?",
      "code": null,
      "options": [
        "Deoarece evenimentele din proces trebuie aduse la cunoştinţa sistemului",
        "Deoarece telecomenzile trebuie confirmate de către operator",
        "Deoarece operatorul trebuie să confirme că a luat la cunoștință de evenimentele din proces și sunt necesare alte taskuri decât cele de tratare"
      ],
      "correct": 2,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 75,
      "source": "Chestionar IP #75",
      "category": "Calitate, Testare & Redundanță",
      "enunt": "Redundanța statică se aplică prin:",
      "code": null,
      "options": [
        "Multiplicarea paralelă a unei funcții de procesare și compararea rezultatelor",
        "Dublarea secvenţială a unei funcţii",
        "Verificarea unor condiţii prin blocuri alternative"
      ],
      "correct": 0,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 76,
      "source": "Chestionar IP #76",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Într-un sistem de telemecanică, efectuarea unei telecomenzi parcurge etapele:",
      "code": null,
      "options": [
        "Selecţie, execuţie",
        "Selecţie, confirmare",
        "Selecţie, execuție, confirmare din proces"
      ],
      "correct": 2,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 77,
      "source": "Chestionar IP #77",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "„Ascunderea\" este utilă pentru:",
      "code": null,
      "options": [
        "O mai bună structurare a claselor",
        "Definirea unor interfeţe complexe",
        "Definirea unor restricții de acces și „ascunderea\" detaliilor nesemnificative ale unui modul de program"
      ],
      "correct": 2,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 78,
      "source": "Chestionar IP #78",
      "category": "Arhitectură Software & SOA",
      "enunt": "Configurația larg distribuită utilizează:",
      "code": null,
      "options": [
        "Legătura multipunct RS485",
        "Magistrala fieldbus",
        "Reţele WAN şi protocoale de comunicaţii potrivite"
      ],
      "correct": 2,
      "explanation": "Indiciu: Rețele WAN + protocoale potrivite"
    },
    {
      "id": 79,
      "source": "Chestionar IP #79",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "La Windows NT 4, concurența era implementată prin:",
      "code": null,
      "options": [
        "Preempţiune ordonată după 31 priorităţi pe 4 paliere simple",
        "Preempțiune, cu ordonare după 31 priorități pe 2 paliere: 4 clase de prioritate și 5 niveluri pe fiecare clasă",
        "Multithreading cooperativ bazat pe cozi FIFO"
      ],
      "correct": 1,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 80,
      "source": "Chestionar IP #80",
      "category": "Arhitectură Software & SOA",
      "enunt": "Categoriile de prestatori (server) în arhitectura client-server la Windows NT 4 sunt:",
      "code": null,
      "options": [
        "Monitorul, WIN32, DLL",
        "Windows NT Executive, WIN32",
        "I/O Manager, NT Executive, WIN32"
      ],
      "correct": 1,
      "explanation": "Indiciu: Windows NT Executive, WIN32"
    },
    {
      "id": 81,
      "source": "Chestionar IP #81",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Un fir de execuție în Windows NT 4 este:",
      "code": null,
      "options": [
        "Un proces",
        "Un task",
        "O cale de execuție în interiorul unui proces"
      ],
      "correct": 2,
      "explanation": "Indiciu: O cale de execuție în interiorul unui proces"
    },
    {
      "id": 82,
      "source": "Chestionar IP #82",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Sistemul UNIX nu e foarte răspândit în conducerea de proces deoarece prezintă:",
      "code": null,
      "options": [
        "Preţ prohibitiv",
        "Nepotrivire cu necesitățile de timp real",
        "Lipsa unităţii şi sintaxă greoaie"
      ],
      "correct": 1,
      "explanation": "Indiciu: Nepotrivire cu necesitățile de timp real"
    },
    {
      "id": 83,
      "source": "Chestionar IP #83",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Familiile mai reprezentative de sisteme de operare dedicate sunt:",
      "code": null,
      "options": [
        "OS-2, WARP, QNX",
        "OS-9, QNX, Windows CE",
        "OS-9, QNX, VxWorks/Microworks"
      ],
      "correct": 2,
      "explanation": "Indiciu: OS-9, QNX, VxWorks/Microworks"
    },
    {
      "id": 84,
      "source": "Chestionar IP #84",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Sistemele de operare dedicate folosesc pentru alocarea unității centrale:",
      "code": null,
      "options": [
        "Priorităţi fixe",
        "256 priorităţi",
        "Planificarea circulară (round-robin)"
      ],
      "correct": 2,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 85,
      "source": "Chestionar IP #85",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Ce este o revizie?",
      "code": null,
      "options": [
        "O nouă versiune care înlocuiește versiunea veche și reflectă evoluția prin depanare şi îmbunătățire",
        "O nouă versiune cu aceeaşi funcţionalitate pentru situaţii uşor diferite (alternativă)",
        "Un mecanism grafic ce arată variaţiile"
      ],
      "correct": 0,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 86,
      "source": "Chestionar IP #86",
      "category": "UML & Modelare Obiectuală",
      "enunt": "Când o clasă trebuie să gestioneze un număr de obiecte de aceeaşi clasă, se adaugă:",
      "code": null,
      "options": [
        "Un pattern Adapter",
        "O clasă observator între ele",
        "O clasă container între clasa primară şi setul de obiecte"
      ],
      "correct": 2,
      "explanation": "Indiciu: Clasă container între ele"
    },
    {
      "id": 87,
      "source": "Chestionar IP #87",
      "category": "Șabloane de proiectare (Design Patterns)",
      "enunt": "În modelul (pattern) Rendezvous participă obiectele:",
      "code": null,
      "options": [
        "Rendezvous, Lock, Thread",
        "Rendezvous, Lock, Client, Context",
        "Rendezvous, Wait, Semaphore, Thread"
      ],
      "correct": 0,
      "explanation": "Indiciu: Rendezvous, Lock, Thread"
    },
    {
      "id": 88,
      "source": "Chestionar IP #88",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Analiza software este:",
      "code": null,
      "options": [
        "Disciplina care determină ce trebuie făcut, preluând problema clientului şi exprimând-o într-un mod inteligibil pentru dezvoltatori",
        "Disciplina care determină cum trebuie proiectată arhitectura",
        "Activitatea de negociere a bugetului cu clientul"
      ],
      "correct": 0,
      "explanation": "Indiciu: CEL MAI LUNG"
    },
    {
      "id": 89,
      "source": "Chestionar IP #89",
      "category": "Paradigme & Modele de Dezvoltare IP",
      "enunt": "Problema întreţinerii (simplă) rezultă dacă:",
      "code": null,
      "options": [
        "Mai mulți proiectanţi au drepturi simultane de acces și modificare asupra aceloraşi date (cod sursă)",
        "Se menţin copii multiple ale aceluiaşi cod sursă",
        "Doi proiectanţi compilează simultan module diferite"
      ],
      "correct": 0,
      "explanation": "Indiciu: CEL MAI LUNG (acces/modificare simultană)"
    }
  ]
};
