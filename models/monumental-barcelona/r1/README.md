# La Monumental — Barcelona · r1

Reconstrucció exterior sintètica de la plaça de toros Monumental per a maquetes territorials: arena oberta, sis grans trams de grada baixa, galeria superior, coberta anular estreta i alta, vuit torres i pantalla d’entrada sud-oest. Les quatre torres meridionals tenen cúpules ovoidals; les quatre septentrionals tenen teulades baixes de quatre vessants, tal com mostren l’ortofoto actual i les cotes LiDAR. Els annexos independents de la parcel·la es mantenen en la cartografia general.

**74.808 bytes**, 3.076 vèrtexs, 6.188 triangles i un únic component tancat de volum positiu. Sense textures, recursos externs ni transformacions de node. La base del GLB és a 13,5 m ASL i el màxim a 48 m ASL; l’altura del fitxer, incloent el fonament enterrat, és de 34,5 m. No s’ha representat la plaça com una extrusió de les plantes cadastrals.

## Forma i mesures

La planta de coberta i la seva obertura provenen de la petjada RTT `icgc-883143`. El centre és `[2.1812192400471395, 41.4000983644112]`. S’han contrastat la planta, la secció i l’alçat originals d’Ignasi Mas Morell conservats al COAC amb l’ortofoto i fotografies actuals. Els documents històrics orienten la forma; no s’han traslladat literalment tots els remats de projecte a l’edifici actual.

Les 61 consultes DSM d’1 m i DTM de 0,5 m, LiDAR 2021–2023, conserven les coordenades de les cel·les i els URL a `source-measurements.json` i `radial-source-measurements.json`. Datum ortomètric ICGC EGM08D595:

| Element | Font observada | Simplificació |
| --- | --- | --- |
| Arena | DTM 15,40–15,56 m; radi cartogràfic habitual 27,3 m | Obertura circular de radi 27,3 m; el consumidor aporta el terreny, sense disc de model afegit |
| Grada baixa descoberta | DSM d’uns 16,86 m a r27 fins a 23,62 m a r41 | Sis trams amples, amb diferències de fins a 1,26 m als controls DSM |
| Coberta anular | Radi interior 41,16–42,19 m; DSM habitual 38,74–39,35 m | Petjada original i superfície a 38,95 m, amb gruix reforçat d’1,1 m |
| Quatre cúpules sud | DSM 47,34–48,00 m | Perfils ovoidals facetats fins a 48 m, sobre torres quadrades |
| Quatre teulades nord | DSM 40,94–41,41 m | Quatre vessants fins a 41,4 m |
| Peus exteriors | DTM al carrer de 14,55–18,43 m | Fonament a 13,5 m, per sota del terreny; cotes absolutes de coberta conservades |

Les grades no pugen com un con fins als 39 m de la coberta: es conserva la separació vertical de la galeria coberta. El DTM dins les grades reté part del cos construït i no s’ha utilitzat com si fos el peu exterior. Les bases no aplanen el barri: s’utilitza `anchorElevation`, sense `terrainBaseElevation`.

Les posicions de les torres tenen una aproximació d’entorn d’1 m; els gruixos, els arcs, la pantalla d’entrada i les divisions de grada són interpretacions sintètiques. Els rebaixos apuntats de façana ajuden a llegir la peça en un sol color, però no reprodueixen totes les obertures. S’ometen les rajoles, els seients individuals, les columnes fines, la decoració i les petites baranes. La coberta reforçada i els remats no constitueixen una secció constructiva certificada. La revisió de semblança de l’usuari continua pendent.

## Substitució amb Cadastre, ICGC i OSM

La família `ES.SDGC.BU.1637801DF3813F` inclou tota la parcel·la. Les parts 7 i 18 són els dos anells de la plaça: Cadastre els assigna dues i una plantes, que Relleu Obert estima en 6 i 3 m. Aquest és l’origen del volum excessivament baix. Les deu parts restants són annexos; **no es declara la família completa**.

`replacement.mode: "footprint"` conserva la geometria exterior no modelada. Només s’identifiquen com a contraparts completes:

- `icgc-883143`: l’anell construït RTT.
- `ES.SDGC.BU.1637801DF3813F_part7` i `ES.SDGC.BU.1637801DF3813F_part18`: els dos anells cadastrals. El forat del primer coincideix exactament amb l’exterior del segon.
- `40914453`: l’anell alt de la capa d’edificis d’OpenFreeMap comprovat al retall. És un identificador de la font tessel·lada, no un número de via OSM.

Identificar els anells complets evita que quedin petites franges de la font general fora de l’envolupant per les diferències entre cartografies. L’agregat baix d’OpenFreeMap `40914503`, que també abasta annexos, es retalla només geogràficament. `replacement-evidence.json` conserva l’abast comprovat. L’envolupant de substitució inclou l’arena per evitar que una grada general hi deixi una tapa; el GLB conserva l’arena oberta.

Cal Relleu Obert **0.24.13 o posterior** per al mode de substitució per petjada. No cal un canvi de codi de Relleu Obert per incorporar aquesta entrada. Els modes amb altura limitada o sense edificis continuen aplicant-se: per veure la geometria singular completa cal utilitzar les alçades de la font.

## Validació local

El Float32 exportat passa la comprovació de triangles sense àrea, arestes col·lapsades, arestes obertes, orientació i cicles incidents de vèrtex. Un únic component positiu. La projecció queda dins l’envolupant amb un màxim numèric exterior de 0,064 mm reals. `audit.json` documenta la neteja local i la malla exportada; no s’ha aplicat una simplificació global.

Controls al motor real de **Relleu Obert 0.25.17**, amb petjades i parts reals de Cadastre:

| Cas | Maqueta | Gir | Comprovacions |
| --- | --- | --- | --- |
| Complet | 200 × 200 mm, 1:1.000 | +7° | Cobertes, vuit contactes, façanes, arena i espai sota coberta; deu annexos conservats |
| Girat | 160 × 160 mm, 1:2.000 | −29° | Els mateixos controls amb altra escala i gir; deu annexos conservats |
| Parcial | 100 × 100 mm, 1:1.000, centre desplaçat 32 m a l’est | +21° | Malla tallada, superfícies i façanes dins el retall; buits conservats |

El cas complet també es contrasta amb ICGC i amb OSM via OpenFreeMap. Els controls de superfície i façana llegeixen els triangles exportats directament, sense reconstruir ni reparar el sòlid per mesurar-lo. Es comproven també tots els materials als sis buits, els modes d’altura limitada i sense edificis, i el tancament de les malles resultants. Els informes `relleu-obert-*.json` identifiquen la font, el retall i el SHA del GLB.

En aquesta sessió el servei MET5 antic ha respost HTTP 404. La càrrega ordinària de Relleu Obert ha utilitzat **Mapterhorn**, que és el terreny real de les proves; no s’afirma una validació amb MET5. L’arena queda entorn de 15,25–15,38 m i els sis controls de buit queden lliures també de terreny. Les cotes arquitectòniques es contrasten separadament amb les consultes ICGC fines. No s’ha canviat el proveïdor del consumidor ni s’ha inventat un terreny per fer passar els controls.

Les vistes frontal, lateral i obliqua s’han revisat contra les referències. Build del visor i comprovació geogràfica locals; la web publicada i CI les comprova l’usuari. La revisió interactiva final, el laminat i la impressió continuen pendents. No s’ha exportat una maqueta regional 3MF: l’usuari la generarà des de Relleu Obert.

Regeneració sense xarxa, amb les dependències del repositori:

```sh
node --max-old-space-size=256 scripts/generate-monumental-barcelona.mjs /ruta/feature.json
python scripts/render-thumbnail.py models/monumental-barcelona/r1/print.glb --camera -1 1.1 1
```

SHA-256 del GLB: `2a7b9c266defe16a213c4e8d37b748b2384191aef1a07d36c62e6727ae6dc81f`.

## Fonts i llicències

Geometria pròpia sota **CC BY 4.0**, amb planta i dades d’elevació **ICGC CC BY 4.0**. Els plànols i les fotografies de tercers són referències de treball; no s’han incorporat com a textures ni es redistribueixen. La geometria OSM de `replacement-evidence.json`, utilitzada per comprovar la substitució, és separada del GLB i conserva l’atribució © OpenStreetMap contributors i la llicència ODbL 1.0. Les parts cadastrals s’han utilitzat per comprovar identitats i volums generals, no per inferir l’alçada real a partir del nombre de plantes.

- [COAC: Monumental, plànols i fotografies](https://www.arquitecturacatalana.cat/ca/obres/placa-de-toros-monumental).
- [Gestor de la Monumental](https://www.monumentalbarcelona.com/language/es/home/).
- [RTT ICGC, edificis](https://geoserveis.icgc.cat/vector01/rest/services/topografia_territorial/MapServer/10), [elevacions territorials](https://geoserveis.icgc.cat/servei/catalunya/elevacions-territorial/wms), [ortofoto](https://geoserveis.icgc.cat/servei/catalunya/orto-territorial/wms) i [reutilització ICGC](https://www.icgc.cat/ca/LICGC/Informacio-publica/Transparencia/Reutilitzacio-de-la-informacio).
- [Cadastre INSPIRE BU](https://ovc.catastro.meh.es/INSPIRE/wfsBU.aspx) i [llicència](https://www.catastro.hacienda.gob.es/webinspire/documentos/Licencia.pdf).
- [OpenFreeMap](https://openfreemap.org/quick_start/) i [atribució OSM](https://www.openstreetmap.org/copyright).
