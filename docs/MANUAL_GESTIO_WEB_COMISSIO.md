# Manual de Gestió de la Web — Comissió de Festes d'Ares del Maestrat

Aquesta guia explica de manera pràctica com funciona la web oficial (**comiares.es**) i com qualsevol membre de la Comissió pot gestionar els seus continguts des de l'ordinador o des del mòbil.

---

## 1. Com està organitzada la web pública?

La web és totalment **bilingüe**: tots els continguts es mostren en **valencià** a l'adreça principal (`comiares.es`) i en **castellà** a `comiares.es/es/`. Els visitants poden canviar d'idioma en qualsevol moment des del selector superior.

| Apartat públic | Adreça | Què hi veuen els visitants? |
| :--- | :--- | :--- |
| **Portada (Inici)** | `/` | Vídeo/capçalera, missatge de benvinguda, compte enrere de festes, pròxims actes destacats, últimes notícies, l'oratge a Ares i preguntes freqüents (FAQs). |
| **Notícies** | `/noticies/` | Comunicats, anuncis i cròniques amb enllaç propi llest per compartir per WhatsApp o xarxes socials amb foto de previsualització. |
| **Programació** | `/programacio` | Calendari mensual i setmanal interactiu (amb disseny unificat d'estil Bento), cercador d'actes, filtres per categories i botó per guardar tota la programació al calendari del mòbil (`.ics`). |
| **Tenda** | `/tenda/` | Catàleg de marxandatge (samarretes, tote bags, rinyoneres...) i tiquets de menjars/jornades (ex. *Abrasa'm*), amb carret i confirmació per correu electrònic. |
| **Galeria** | `/galeria` | Fotografies classificades per anys o esdeveniments amb visor a pantalla completa. |
| **El Temps** | `/temps` | Predicció meteorològica oficial d'AEMET per a Ares del Maestrat (temperatura per trams horaris, pluja, vent i neu). |
| **Qui som / Contacte** | `/quisom`, `/contacte` | Informació sobre la Comissió, xarxes socials (`@comi_ares`) i canals de contacte. |

> **Nota:** Quan guardeu qualsevol canvi al panell d'administració, les dades es desen al núvol a l'instant. A més, si publiqueu o editeu una notícia, el sistema reconstrueix automàticament en 1-2 minuts les pàgines perquè WhatsApp i Google mostren la foto i el titular nous.

---

## 2. Accés i navegació pel Panell d'Administració (`/admin`)

Per entrar al panell privat, accediu a **`https://comiares.es/admin/`** i introduïu el vostre **correu electrònic** i **contrasenya**.

### Com moure's pel menú lateral
* **En ordinador**: teniu sempre visible a l'esquerra el menú amb totes les seccions i un **cercador ràpid** a dalt (podeu prémer `Ctrl + K` o `⌘ + K` per buscar qualsevol apartat a l'instant).
* **En mòbil**: premeu la icona de les tres ratlles (`☰`) a dalt a l'esquerra per desplegar el menú lliscant.
* **Botó «Arrere» del navegador**: cada pestanya del panell queda registrada a l'historial (`#tasks`, `#camisetes`, `#events`, etc.), de manera que en prémer **Arrere** (o fer el gest al mòbil) tornareu a la pestanya anterior del panell en lloc d'eixir de la web.
* **El teu perfil i Mode Fosc**: a la cantonada superior dreta veureu la vostra foto i nom. Si hi feu clic (o aneu a *Web i Sistema → Perfil d'usuari*), podeu canviar el vostre **nom visible** i pujar una **foto d'avatar**. Al costat teniu el botó de **Mode Fosc / Clar** (lluna/sol, que per defecte segueix la preferència del vostre dispositiu i es guarda automàticament) i la icona per tancar sessió.

---

## 3. Funcionament de cada apartat del Panell

### 3.1. Inici (Dashboard de Resum, Notificacions i Analítica)
És la pantalla de benvinguda quan entreu al panell:
* ** safata d'avisos de mencions (`@`)**: si algun company de la Comissió et cita amb `@ElTeuNom` (o `@Tots`) dins d'un comentari d'una tasca, apareixerà un avís blau destacat dalt de tot d'*Inici* (i un indicador `@N` al menú lateral). Des d'ací pots prémer **«Obrir tasca →»** per anar directament al comentari o marcar-lo com a llegit (`✓`). Quan obris la tasca, l'avís es marca com a llegit automàticament.
* A la barra superior podeu alternar entre:
  * **Resum**: vista general amb el calendari del mes, els pròxims actes programats, l'estat en viu de les reserves dels productes oberts a la tenda i les tasques pendents.
  * **Analítica**: estadístiques pròpies de la web dels últims 7 dies (impressions de pàgina, visitants únics, percentatge d'ús des de mòbil vs. ordinador, pàgines més vistes i botons amb més clics).
  * **Calendari**: vista centrada en el calendari d'actes per consultar o afegir actes ràpidament.
  * **Tasques**: accés directe al tauler Kanban de la Comissió.

---

### 3.2. Tasques (Tauler Kanban i Finestra Emergent d'Estil Asana)
Aquest apartat serveix perquè tota la Comissió s'organitze la faena sense perdre res pels grups de WhatsApp. Tots els canvis es sincronitzen **en temps real** entre tots els membres connectats.

* **Les 4 columnes del Tauler**:
  1. **Per fer** (blau): tasques pendents de començar.
  2. **En curs** (taronja): tasques que algú ja està fent.
  3. **En revisió** (morat): tasques fetes que cal repassar o confirmar.
  4. **Completades** (verd): faena acabada.
* **Com moure tasques**: en ordinador, arrossegueu la targeta d'una columna a una altra (*drag & drop*) o reordeneu-la de dalt a baix. També podeu prémer la fletxeta `›` de la part superior dreta de la targeta per passar-la al següent estat.
* **Finestra emergent central (pop-up d'estil Asana) i autoguardat**:
  * Podeu crear una tasca ràpida prement **`+ Afegir tasca`** al peu de qualsevol columna, o prémer **`+ Nova tasca`** a dalt a la dreta.
  * En fer clic damunt de qualsevol tasca s'obri al centre de la pantalla una finestra emergent tipus **Asana** on tots els canvis sobre una tasca existent **es guarden automàticament** (`✓ Guardat`):
    * **Botó superior `✓ Marcar com a completada`**: permet donar per feta o reobrir la tasca amb un sol clic.
    * **Responsable**: podeu assignar la tasca a **Tots (Comissió)** o a un soci concret.
    * **Data de venciment (Calendari propi)**: en fer clic s'obri un calendari visual amb dreceres ràpides (**Hui**, **Demà**, **+7 dies** o **Esborrar**). La targeta mostrarà automàticament els dies restants (`4d`, `Hui` o en roig si ha vençut).
    * **Estat, Àrea/Projecte i Etiquetes**: classifiqueu per esdeveniment (*Abrasa'm*, *Festes d'Agost*, *Tenda*...) i etiquetes de colors (*Logística*, *Tenda*, *Xarxes*, *Disseny*, *Música*, *Ajuntament*, *Economia*, *Urgent*).
    * **Descripció amb mencions (`@`) i arxius adjunts (`📎`)**: afegiu detalls ampliats, citeu qualsevol company amb **`@nom`** (o el botó `@ Citar`) i adjunteu PDFs, excels, pressupostos o imatges amb **`Adjuntar arxiu`** (també podeu apegar captures de pantalla directament amb `Ctrl + V`).
    * **Subtasques seleccionables (amb fitxa pròpia)**: dividiu una tasca gran en passos menuts (la barra i l'anell de `%` es calculen sols). **Podeu fer clic damunt de qualsevol subtasca (`Obrir ›`) per entrar dins d'ella** i assignar-li responsable, data límit, descripció, arxius adjunts i comentaris propis, tornant a la tasca principal des de la barra superior (`← Tasca principal`).
    * **Comentaris amb `@nom` i arxius adjunts (`📎`)**: al peu de la finestra podeu escriure comentaris, adjuntar documents o fotos amb el botó **`Adjuntar`** i citar qualsevol soci escrivint **`@`** (o prement **`@ Citar soci`**). Tant si citeu algú en un comentari com en la descripció (d'una tasca o d'una subtasca), la persona citada rebrà una **notificació destacada a la pestanya d'Inici**.
* **Altres vistes útils**: a la barra superior podeu canviar entre **Tauler**, **Llista**, **Cronograma** (ordenat per setmanes) i **Venciments** (només tasques amb data pròxima o vençuda), a més de filtrar per persona o buscar per paraula.

---

### 3.3. Notícies
Des d'ací es publiquen totes les novetats i comunicats oficials. En prémer **«Afegir Notícia»** (o **«Editar»** en una existent), s'obri l'**Editor de Notícies**:

1. **Redacció en Valencià**: ompliu el *Títol*, el *Subtítol* (resum curt) i el cos de la notícia utilitzant la barra d'eines (negreta `B`, cursiva `I`, títols `H2`/`H3`, llistes i enllaços). L'enllaç amigable (*Slug*) es genera automàticament a partir del títol.
2. **Traducció automàtica al Castellà**: canvieu a la pestanya superior **«Castellano»** i premeu el botó **«Traduir al Castellà»**. El sistema traduirà automàticament el títol, subtítol, text i descripcions; només cal fer-li una ullada ràpida per verificar noms propis.
3. **Imatges**:
   * Pugeu una **foto de portada** (recomanat format horitzontal `16:9`, p. ex. `1200x675 px`) i escriviu una breu descripció SEO (*Alt Text*).
   * Opcionalment, podeu pujar **imatges addicionals** que es mostraran com a galeria al final de la notícia.
4. **Estat de publicació i dates**:
   * Per triar la **Data i hora de publicació / programació** o la **Data d'edició**, feu clic al selector de calendari visual (amb dreceres ràpides *Hui*, *Demà*, *+7 dies* i selecció d'hora).
   * **Publicat**: ix immediatament a la web.
   * **⏰ Programat**: si trieu una data i hora futures al camp *Data i hora de publicació*, la notícia es mantindrà oculta i es publicarà sola quan arribe el moment.
   * **Esborrany**: queda guardada en privat dins l'admin sense mostrar-se al públic per acabar-la més tard.
5. **Notificacions Push (`🔔`)**: per seguretat, la casella ve **desmarcada per defecte** per evitar enviaments accidentals en editar una notícia. Si voleu avisar els veïns d'una notícia nova publicada, marqueu la casella abans de guardar.

> **Consell:** Marqueu la casella de Notificació Push (`🔔`) només quan publiqueu una notícia nova important; deixeu-la desmarcada quan feu correccions o canvis menors.

---

### 3.4. Programació (Programa d'actes)
Permet gestionar tots els actes de festes patronals, jornades, Sant Antoni, etc.

* **Afegir o editar un acte**: premeu **«Afegir Acte»**, ompliu el nom en valencià, data (mitjançant el calendari visual Bento amb dreceres ràpides), hora d'inici, localització, categories, foto opcional, resum curt (el que es veu al llistat) i informació ampliada (el que es veu en obrir el detall de l'acte). Premeu **«Traduir al Castellà»** a dalt del formulari per omplir automàticament els camps en castellà.
* **Calendari de filtres**: feu clic en qualsevol dia marcat amb puntet al calendari Bento de l'esquerra per veure només els actes d'aquell dia; premeu *«Tots els actes»* per tornar a veure el llistat sencer.
* **Colors i etiquetes de categoria**: a la part inferior de la pàgina podeu prémer **«Crear Etiqueta»** per afegir noves categories o triar el color de fons i de text de cada etiqueta, i prémer **«Guardar Colors»**.

---

### 3.5. Tenda i Reserves
Aquest apartat es divideix en tres blocs molt importants:

#### A) Gestió del Catàleg de la Tenda
Ací controleu tots els productes que apareixen a `/tenda/`:
* **Crear o editar producte**: nom, slug, preu, estat de reserves (*Reserves Obertes*, *Reserves Tancades* o *Esgotat*), visibilitat, categoria (ex. *Roba*, *Complements*, *Menjars*), foto principal, fotos extra de galeria i descripció en ambdós idiomes.
* **Botons ràpids de cada producte**:
  * **Fletxes `↑` / `↓`**: canvien l'ordre en què es mostren els productes (nota: a la web pública els productes amb *Reserves Obertes* sempre es prioritzen davant dels tancats).
  * **Cadenat (`🔒` / `🔓`)**: tanca o obri les reserves del producte amb un sol clic. Quan un producte està tancat, la web bloqueja totalment noves comandes.
  * **Ull (`👁️`)**: oculta temporalment el producte de la tenda pública sense esborrar-lo, o el torna a fer visible.
  * **Llapis / Paperera**: edita la fitxa o elimina el producte.

*Nota:* Els productes de roba/marxandatge generen instruccions de pagament per **transferència bancària** amb un codi de concepte únic, mentre que els productes gastronòmics/presencials (com el dinar de l'*Abrasa'm*) permeten triar menú, anotar **al·lèrgies o intoleràncies** i indiquen pagament presencial el dia de l'acte.

#### B) Llistat de Reserves Rebudes
Mostra totes les comandes fetes pels usuaris juntament amb un resum superior (total de reserves, unitats/menús totals, pagades, pendents i recaptació):
* **Cercador i filtres combinats**: podeu filtrar per **producte** (desplegable superior), per **estat** (*Tots*, *Pendents*, *Pagades*, *Cancel·lades*) i buscar instantàniament per **nom, correu, concepte o nota**.
* **Accions en lot (selecció múltiple)**: marqueu les caselles de l'esquerra (o la casella superior per seleccionar totes les visibles) per **validar pagaments en bloc**, **cancel·lar** o **descarregar un CSV** només de les reserves seleccionades.
* **Validar pagament**: quan comproveu al banc (o en mà) que un client ha pagat, premeu el botó verd **«Validar»** de la seua fila. L'estat es guarda primer a la base de dades i, un cop confirmat, el sistema li envia automàticament el correu electrònic de confirmació.
* **Avís de Recollida**: quan tingueu la comanda llesta per repartir, podeu enviar el correu informatiu dels punts i horaris de recollida de manera individual (icona blava de paquet a la fila) o a tots els clients amb estat *Pagat* (respectant el filtre de producte actiu) amb el botó blau superior **«Notificar Recollida a Pagats»**.
* **Descarregar CSV**: descarrega un fitxer compatible amb **Excel / Google Sheets** amb tots els noms, talles/menús, imports, estats i notes d'al·lèrgies, ideal per portar la llista impresa el dia de repartiment.

#### C) Configuració d'Emails Automàtics (EmailJS)
A la part inferior es troben els identificadors de les plantilles de correu automàtic i botons per enviar un correu de prova. **No cal modificar aquests codis** llevat que es canvie el compte de correu tècnic de la Comissió.

---

### 3.6. Galeria
Permet alimentar l'apartat públic de fotografies:
1. Premeu **«Pujar Foto»**.
2. Podeu seleccionar **una o moltes fotos de cop** des del mòbil o l'ordinador (es comprimeixen automàticament perquè la web carregue ràpid).
3. Trieu la **Categoria / Any** al desplegable (ex. *Festes 2025*, *Sant Antoni 2026*...) o seleccioneu l'opció de crear una categoria nova indicant el nom en valencià i castellà.
4. Des del filtre superior de la taula podeu revisar cada àlbum i esborrar qualsevol imatge si s'ha pujat repetida.

---

### 3.7. Preguntes Freqüents (FAQs)
Gestiona el bloc de preguntes desplegables de la pàgina principal (per exemple: *Quan són les festes?*, *Com puc fer-me soci o col·laborar?*, *On es recullen les comandes?*).
* Premeu **«Nova FAQ»** per afegir una pregunta amb la seua resposta en valencià i castellà.
* Després d'afegir, editar o esborrar preguntes, recordeu prémer el botó negre inferior **«Guardar Canvis»**.

---

### 3.8. Secció «Web i Sistema» (Menú lateral inferior)
Dins del grup desplegable **Web i Sistema** del menú esquerre trobareu quatre eines de configuració general:

* **Portada (Home)**: permet decidir l'ordre dels blocs de la pàgina d'inici amb les fletxes (`↑` / `↓`), ocultar o mostrar qualsevol secció amb la icona de l'ull (`👁️`) —per exemple, amagar el bloc de pròxims actes quan no hi ha res programat— i editar el text de benvinguda. En acabar, premeu **«Guardar Canvis de la Home»**.
* **Compte enrere**: permet activar o desactivar el rellotge de compte enrere de la portada i definir el títol, la descripció i la data/hora exacta d'inici (amb el selector de calendari visual Bento) de les pròximes festes o esdeveniment especial.
* **Còpies de seguretat**: amb el botó **«Exportar a JSON»** podeu descarregar a l'ordinador una còpia completa de totes les notícies, actes i galeria de la web.
* **Perfil d'usuari**: per actualitzar el vostre nom de soci i la foto de perfil que es veu al panell i a les tasques Kanban.

> **Important:** Abans de fer una neteja gran d'actes d'un any anterior o canvis massius, aneu a *Web i Sistema → Còpies de seguretat* i descarregueu una còpia amb **«Exportar a JSON»**. Així sempre podreu recuperar qualsevol dada en segons.

---

## 4. Resum ràpid: què fer en els casos més habituals?

* **Publicar un anunci o cartell nou**: *Notícies → Afegir Notícia* → escriure en valencià → pestanya *Castellano* → *Traduir al Castellà* → pujar foto de portada → *Guardar Notícia*.
* **Apuntar una faena pendent per a la Comissió**: *Tasques → + Nova tasca* → posar títol, àrea, etiquetes, data límit i responsable → *Guardar tasca*.
* **Tancar inscripcions d'un dinar o d'una samarreta**: *Tenda i Reserves* → prémer el botó del cadenat (`🔒`) del producte.
* **Treure la llista en paper d'inscrits a un dinar o samarretes**: *Tenda i Reserves* → filtrar el producte al desplegable → prémer *Descarregar CSV* i obrir-lo amb Excel.
