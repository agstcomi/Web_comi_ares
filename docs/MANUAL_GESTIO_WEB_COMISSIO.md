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
* **Safata d'avisos de mencions (`@`)**: si algun company de la Comissió et cita amb `@ElTeuNom` (o `@Tots`) tant a la **descripció** com en un **comentari** d'una tasca o subtasca, apareixerà un avís blau destacat dalt de tot d'*Inici* (i un indicador `@N` al menú lateral). Des d'ací pots prémer **«OBRIR →»** per anar directament a la tasca o subtasca exacta, o marcar l'avís com a llegit (`✓`). En obrir la tasca, l'avís es marca com a llegit automàticament.
* A la barra superior podeu alternar entre:
  * **Resum**: vista general amb el calendari del mes, els pròxims actes programats, l'estat en viu de les reserves dels productes oberts a la tenda i les tasques pendents.
  * **Analítica**: estadístiques pròpies de la web dels últims 7 dies (impressions de pàgina, visitants únics, percentatge d'ús des de mòbil vs. ordinador, pàgines més vistes i botons amb més clics).
  * **Calendari**: vista centrada en el calendari d'actes per consultar o afegir actes ràpidament.
  * **Tasques**: accés directe al tauler Kanban de la Comissió.

---

### 3.2. Tasques (Gestor Kanban, Subtasques, Adjunts i Citacions)

L'apartat de **Tasques** (`/admin/#tasks`) és l'espai d'organització interna de la Comissió. Està pensat per substituir els missatges solts de WhatsApp —on sovint es perden pressupostos, telèfons o encàrrecs— per un tauler visual compartit. Qualsevol canvi fet des del mòbil o l'ordinador es desa al núvol i **es sincronitza en temps real** per a tota la resta de socis.

---

#### 3.2.1. Les 4 columnes del Tauler Kanban i lectura d'una targeta

El tauler s'organitza d'esquerra a dreta seguint el recorregut natural de qualsevol faena de festes:

![Infograma 1 — Cicle de vida d'una tasca al flux Kanban i anatomia d'una targeta](img/infograma-flux-kanban.png)

1. **Per fer** *(barra blava)*: totes les idees, compres, tràmits o gestions pendents d'iniciar.
2. **En curs** *(barra taronja)*: faenes que algun membre ja ha assumit i està gestionant.
3. **En revisió** *(barra morada)*: faenes pràcticament llistes que necessiten el vistiplau de la resta (validar un pressupost amb tresoreria, aprovar un cartell abans d'imprimir, etc.).
4. **Completades** *(barra verda)*: tasques finalitzades. Es conserven com a registre històric fins que decidiu netejar la columna.

**Com moure i gestionar targetes sobre el tauler:**
* **Arrossegar i amollar (*Drag & Drop*)**: en ordinador, agafeu qualsevol targeta i moveu-la d'una columna a una altra per canviar-ne l'estat, o col·loqueu-la més amunt o més avall dins de la mateixa columna per marcar quina va primer.
* **Avanç ràpid amb un toc (`›`)**: a l'extrem superior dret de cada targeta hi ha una fletxeta (`›`) que passa la tasca a la columna següent sense haver d'arrossegar-la (molt pràctic des del mòbil).
* **Reassignació ràpida des de la targeta**: si feu clic directament sobre el nom/avatar del responsable que ix a la targeta, podeu canviar qui s'encarrega de la faena al moment sense ni tan sols obrir la finestra. Les tasques assignades a tu es distingeixen amb una **vora fosca a l'esquerra**.
* **Menú de columna (`+` i `⋮`)**: a la capçalera de cada columna teniu el botó `+` (per afegir una targeta directament en aquell estat) i el menú de tres punts `⋮`, que permet **ordenar la columna per data de venciment** o **buidar totes les tasques completades** d'un sol clic.

![Vista real del Tauler Kanban amb les 4 columnes, filtres superiors i comptadors d'avisos](img/tasques-tauler-kanban.png)

---

#### 3.2.2. Les 4 vistes de treball i barra de filtres superiors

Segons el moment de l'any, podeu canviar com es mostren les mateixes tasques des del selector superior esquerre:

| Vista | Quan convé utilitzar-la? |
| :--- | :--- |
| **Tauler** | El dia a dia habitual per moure faenes entre *Per fer*, *En curs*, *En revisió* i *Completades*. |
| **Llista** | Quan hi ha moltes tasques acumulades i voleu revisar-les en format taula compacta i marcar caselles ràpidament. |
| **Cronograma** | Les setmanes prèvies a Festes d'Agost o a l'*Abrasa'm*, ja que agrupa les faenes per setmanes i dates per veure l'ordre temporal. |
| **Venciments** | Per centrar-se únicament en les tasques urgents, les que vencen hui o les que porten retard (en roig). |

A la part dreta disposeu d'un **resum en temps real** (*en total*, *en marxa*, *completades* i *assignades a tu*), un **cercador instantani** per títol, àrea o etiqueta, i el **filtre per persona** (*Tots els membres* o un soci concret) per veure només la faena d'un membre.

---

#### 3.2.3. Finestra emergent central (estil Asana) i autoguardat

Per apuntar una tasca ràpida només amb el títol, premeu **`+ Afegir tasca`** al peu de qualsevol columna. Si voleu omplir tots els detalls des del principi, premeu el botó negre **`+ Nova tasca`** o feu clic damunt de qualsevol targeta existent.

S'obrirà al **centre de la pantalla** una fitxa completa inspirada en Asana on **tot el que modifiqueu es guarda sol a l'instant** (veureu l'indicador `✓ Guardat` a la barra superior):

![Finestra emergent central d'una tasca amb responsable, data, etiquetes, citació @Marc i arxius adjunts](img/tasques-popup-asana.png)

* **Barra superior d'accions**:
  * **`✓ Marcar com a completada`**: dóna la tasca per acabada (es posa en verd) o la torna a reobrir en qualsevol moment.
  * **Icona de la paperera (`🗑️`)**: elimina definitivament la tasca si s'ha creat per error.
* **Camps d'organització**:
  * **Responsable**: trieu un soci concret de la llista d'usuaris actius o deixeu **Tots (Comissió)** quan siga una faena col·lectiva.
  * **Data de venciment (Calendari visual propi)**: feu clic a la data per desplegar el calendari integrat de la web, que inclou botons ràpids per triar **Hui**, **Demà**, **+7 dies** o **Esborrar** sense haver de buscar pel mes.
  * **Estat**: canvia la columna actual (*Per fer*, *En curs*, *En revisió*, *Completada*).
  * **Àrea / Projecte**: permet agrupar la tasca dins d'un bloc o festa (*Festes d'Agost*, *Abrasa'm*, *Sant Antoni*, *Comunicació*, *Tenda*...). El camp suggereix automàticament els noms dels actes programats.
  * **Etiquetes de colors**: podeu activar tantes etiquetes com calga (*Logística*, *Tenda*, *Xarxes*, *Disseny*, *Música*, *Ajuntament*, *Economia*, *Urgent*) per identificar el tipus de gestió al tauler.

---

#### 3.2.4. Subtasques navegables (fitxes completes dins d'una tasca)

Quan una faena és gran (per exemple, *«Confirmar equip de so i il·luminació per a l'orquestra»*), no cal crear deu targetes soltes al tauler: podeu dividir-la en **Subtasques** dins de la mateixa fitxa. A mesura que aneu marcant caselles, la barra de progrés i el percentatge (`1/3 · 33%`, `2/3 · 67%`, `100%`) s'actualitzen automàticament a la targeta exterior.

![Infograma 2 — Jerarquia de subtasques navegables i circuit d'avisos amb @nom i adjunts](img/infograma-anatomia-i-mencions.png)

A més de marcar-les com a fetes, **cada subtasca és seleccionable i té la seua pròpia fitxa interna**:
1. Dins del bloc **Subtasques**, passeu el ratolí o toqueu el botó **`Obrir ›`** (o el títol de la subtasca).
2. La finestra central entrarà dins de la subtasca mostrant a dalt una barra de navegació (**`← Nom de la tasca principal / Subtasca`**).
3. Dins de la subtasca podeu assignar un **responsable diferent** del de la tasca principal, posar-li una **data de venciment pròpia**, escriure la seua **descripció**, pujar **arxius adjunts propis** i mantenir un fil de **comentaris independent**.
4. Per tornar a la tasca mare en qualsevol moment, feu clic a l'enllaç superior **`← Nom de la tasca principal`**.

![Detall d'una subtasca oberta amb la barra superior de retorn i el calendari visual Bento desplegat](img/tasques-subtasca-calendari.png)

---

#### 3.2.5. Arxius adjunts (`📎`) i captures enganxades (`Ctrl + V`)

Podeu adjuntar documents tant a la **Descripció** com als **Comentaris** (fins a **10 MB** per arxiu: PDFs, pressupostos, fulls d'Excel/CSV, documents Word o imatges JPG/PNG/WebP):

* **Adjunts a la Descripció (`📎 Adjuntar arxiu`)**: pensats per als **documents fixos de referència** que tothom ha de tindre a mà en obrir la tasca (el pressupost oficial en PDF, el plànol d'ubicació de les barres, l'excels de menús o el cartell definitiu).
* **Adjunts als Comentaris (`📎 Adjuntar`)**: ideals per a **lliuraments i respostes ràpides** durant la conversa (p. ex. *«Ací teniu la foto del quadre elèctric»* o *«Adjunte el justificant de pagament»*).
* **Drecera amb `Ctrl + V` (`⌘ + V` en Mac)**: si feu una captura de pantalla a l'ordinador i l'apegueu directament mentre escriviu a la descripció o al comentari, l'arxiu es puja i s'adjunta tot sol.
* Els PDFs i documents mostren una icona identificativa amb el seu pes i s'obrin en una pestanya nova en fer-hi clic; les imatges mostren una miniatura directa.

![Secció inferior de la fitxa amb el llistat de subtasques navegables («Obrir ›») i el fil de comentaris](img/tasques-popup-subtasques-comentaris.png)

---

#### 3.2.6. Citacions `@usuari` i safata d'avisos a *Inici*

Per avisar un company sense haver d'escriure-li per fora, escriviu el símbol **`@`** seguit del seu nom (o premeu els botons **`@ Citar`** / **`@ Citar soci`**). Es desplegarà un selector amb tots els membres actius del panell i l'opció especial **`@Tots`** (per avisar tota la Comissió alhora).

* **On es pot citar?**: funciona exactament igual dins de la **Descripció** i dins dels **Comentaris**, tant en una **tasca principal** com dins de qualsevol **subtasca**.
* **Com rep l'avís el soci citat?**:
  1. Al menú lateral esquerre apareix un globus blau **`@N`** al costat d'**Inici** (i una notificació flotant si té el panell obert en aquell instant).
  2. Dalt de tot de la pestanya **Inici** es mostra la **safata blava de mencions pendents** indicant qui t'ha citat, en quina tasca o subtasca ho ha fet i el text exacte amb el teu `@Nom` ressaltat.
  3. En prémer **`OBRIR →`**, el panell salta directament a la tasca (o subtasca) corresponent i **marca l'avís com a llegit automàticament**. També podeu descartar avisos amb el botó `✓` o prémer *«Marcar totes com a llegides»*.

![Safata blava d'avisos de citacions pendents a la part superior d'Inici i comptador @3 al menú lateral](img/tasques-mencions-inici.png)

---

#### 3.2.7. Exemple pràctic pas a pas per a la Comissió

Imaginem que cal preparar la **contractació i muntatge de l'orquestra** per a les Festes d'Agost:

1. **Crear la tasca mare**: un soci entra a *Tasques → + Nova tasca*, escriu *«Confirmar equip de so i il·luminació per a l'orquestra»*, tria l'àrea *Festes d'Agost*, marca les etiquetes *Música* i *Logística*, posa la data límit al calendari i puja a la descripció el PDF del pressupost (`📎 Adjuntar arxiu`).
2. **Repartir la faena en subtasques**: dins de *Subtasques*, afegeix tres passos concrets: *«Demanar clau del quadre elèctric»*, *«Preparar camerinos i sopar dels músics»* i *«Coordinar prova de so a les 18:00h»*.
3. **Delegar cada detall**: prem **`Obrir ›`** en la subtasca dels camerinos, li l'assigna a *Laura* amb data límit pel divendres, hi adjunta l'Excel amb les necessitats del grup i escriu a la descripció: *«@Andreu porta la factura per a tresoreria»*.
4. **Rebre l'avís i conversar**: quan *Andreu* entra al panell, veu dalt de tot d'*Inici* l'avís blau de la citació, prem **`OBRIR →`**, revisa la subtasca i respon al comentari adjuntant el comprovant.
5. **Tancar la faena**: el dia de l'actuació, a mesura que cada soci marca la seua subtasca com a feta des del mòbil, la targeta arriba al **100%** i es passa a **Completades**.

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

* **Afegir o editar un acte**: premeu **«Afegir Acte»**, ompliu el nom en valencià, data (mitjançant el calendari visual Bento amb dreceres ràpides), hora d'inici (en format `HH:MM`, p. ex. `21:30`, o orientativa com `Vesprada` / `Matí` si l'hora exacta encara no està confirmada), localització, categories, foto opcional, resum curt (el que es veu al llistat) i informació ampliada (el que es veu en obrir el detall de l'acte). Premeu **«Traduir al Castellà»** a dalt del formulari per omplir automàticament els camps en castellà.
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
  * **Cadenat (`🔒` / `🔓`)**: tanca o obri les reserves del producte amb un sol clic. Quan un producte té les reserves tancades o està esgotat, a la tenda pública es mostra amb una única etiqueta d'estat i un aspecte desaturat i amb opacitat reduïda per indicar clarament que està desactivat, i la web bloqueja totalment noves comandes.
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
