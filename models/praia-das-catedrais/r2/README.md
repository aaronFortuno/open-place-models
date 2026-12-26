# Praia das Catedrais · Ribadeo · r2

The 320 × 120 m window follows the coast east of the main beach access. It covers the Calabazote gully, the detached stack, three arch passages, the cliff-top blowhole (Ollo de Calabazote) and the adjoining shelves. The visible shaft ends at a recessed floor. No route to an unseen sea cave is assumed. The reconstruction represents exposed sand at low tide.

Centre the selection at 43.55448032° N, 7.15260903° W, with a rotation of −20.8° in Relleu Obert. At 1:800 the window fills a 400 × 150 mm print. At 1:1,500 the same print covers 600 × 225 m and includes ordinary regional terrain beyond this reconstruction.

## Evidence and interpretation

- [PNOA, IGN/CNIG](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&REQUEST=GetCapabilities) supplies the [plan reference](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&SRS=EPSG:25829&BBOX=649000,4823900,649420,4824200&WIDTH=2100&HEIGHT=1500&FORMAT=image/jpeg). The outline, stack, openings and rim breaks were interpreted in ETRS89 / UTM zone 29N. The UTM axis of the strip is 22° north of east. The local map frame accounts for grid convergence.
- [MDT2 PNOA 2009–10, Xunta de Galicia, Instituto de Estudos do Territorio](https://ideg.xunta.gal/servizos/rest/services/Elevacions/Mdt2_PNOA09_10/ImageServer) supplies the upper surface. `mdt.f32` contains [the source cutout](https://ideg.xunta.gal/servizos/rest/services/Elevacions/Mdt2_PNOA09_10/ImageServer/exportImage?bbox=649000%2C4823900%2C649420%2C4824200&bboxSR=25829&imageSR=25829&format=tiff&pixelType=F32&size=210%2C150&interpolation=RSP_NearestNeighbor&f=image) as 210 × 150 little-endian Float32 values in row order from the northwest. The first pixel centre is (649001, 4824199) m. Steps are +2 m east and −2 m north.
- The [municipal map](https://caminodesantiago.ribadeo.gal/descargas/XNatural.pdf#page=7), [oblique coastal photograph](https://medioambiente.xunta.gal/voooblicuo/VooOblicuo_3135.jpg), [A Mariña geology guide](https://amarinalucense.gal/es/playa-de-as-catedrais-geoturismo), [geological study](https://www.iux.es/pdf/Estudio_Catedrais.pdf#page=49) and [IGME inventory](https://info.igme.es/ielig/LIGInfo.aspx?Codigo=AL014) provide visual and geological context.
- Aerial imagery and a height field cannot measure the undersides of arches. The soffits, undercuts, strata, sand elevations and minor erosion are modelled interpretations. Sampling more finely than 2 m preserves these shapes without increasing the precision of the survey. This is a print model, unsuitable for navigation or measuring clearance.

## Reproduction and integration

Run these commands from the repository root with dependencies installed.

```sh
node scripts/generate-as-catedrais.mjs
node scripts/generate-as-catedrais.mjs --cutter
```

`coast.mjs` defines a common implicit surface. Marching cubes sample it at 0.5 m horizontally and 0.24 m vertically. Mesh simplification preserves the main passages. The generator audits the final indexed positions, oriented edges, triangle areas, volume and topology.

| File | Purpose | Triangles | Bytes |
| --- | --- | ---: | ---: |
| `print.glb` | Gallery solid with a flat underside, shifted up by 2.56 m | 116,000 | 1,392,896 |
| `cutter.glb` | Volume of air to remove, with absolute orthometric heights | 82,000 | 984,904 |
| `terrain.json` | Local support surface and low-tide outline | — | 76,012 |

Relleu Obert uses the last two files together. The 177 × 77 grid includes a margin to blend into the regional surface. Subtracting the air volume opens the arches and sculpts the strata without stacking a second base on the terrain. The shore outline suppresses marine water locally. The shaft and arches remain part of the same rock material as the surrounding terrain.

## Five-colour landscape printing

The optional `landform.coast` profile in the catalogue enables separate colours in Relleu Obert 0.25.25 and later. Choose the full landscape model and five materials. The defaults are sand, sea, paths, vegetation and rock, in that order. The gallery GLB remains a single solid. The colour separation happens when the landscape is built.

The main rock volume begins at an illustrative elevation of 1.40 m above the vertical datum. This keeps the low-tide floor and the passage floors in the sand material. Very low isolated rock fragments can share the sand colour. The split represents an approximate contact at print scale. The surface coverage follows a [wider PNOA orthophoto](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&SRS=EPSG:25829&BBOX=648720,4823750,649430,4824200&WIDTH=1420&HEIGHT=900&FORMAT=image/jpeg) and local observations. A 10.5 m elevation threshold limits the grassland on coarse regional slopes. The upper grassland excludes the gully, the blowhole rim and mapped paths. A 0.04–0.36 mm height variation on the printable upper skin suggests coastal turf. The surrounding regional relief retains its original geometric resolution.

## Local checks

- [Solid audit](audit.json) and [cutter audit](cutter-audit.json) record two closed, positive-volume meshes, each with three handles. Nine sightlines per arch test three heights and three lateral offsets. Separate vertical probes intersect rock at the crown and at each supporting pier.
- Relleu Obert 0.25.24, full model at 1:1,500 (−12°) and 1:800 (−20.8°), plus pure relief at 1:800. All 27 sightlines clear in each case. The gully, stack, shaft, beach, sea and inland heights were probed in the generated geometry. Each case split into two 200 × 150 mm pieces with no mesh audit errors. No slicer or physical print validation yet.
- Relleu Obert 0.25.25, five materials at 1:800 and 1:1,500. Both pieces in each crop retain all five material slots. The three piers have a shared stone/sand interface. All 27 sightlines remain clear.

## Credit

© Open Place Models contributors. Derived from PNOA orthophotography © IGN/CNIG and MDT2 PNOA 2009–10 © Xunta de Galicia, Instituto de Estudos do Territorio. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Xunta terms](https://mapas.xunta.gal/gl/aviso-legal). The source grid was extracted and converted, then combined with the interpreted coast. Reference photographs are not distributed.
