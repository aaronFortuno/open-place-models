# Praia das Catedrais · Ribadeo · r3

One continuous low-tide reconstruction covers 650 × 240 m. It extends [r2](../r2/README.md) westward to include the indented cliffs by the beach access, three detached rock masses, smaller shelves, two open depressions and the sand between them. The original eastern sector includes the Calabazote gully, Ollo de Calabazote and three open arch passages.

## Framing in Relleu Obert

Both selections fit a 400 × 150 mm print in two 200 × 150 mm pieces.

| Selection | Centre (latitude, longitude) | Rotation | Coverage | Scale |
| --- | --- | ---: | ---: | ---: |
| Whole beach | 43.554459074, −7.154282130 | −12° | 600 × 225 m | 1:1,500 |
| Arches | 43.554480318, −7.152609029 | −20.8° | 320 × 120 m | 1:800 |

The whole-beach framing has 25 m of extra model at either end and 7.5 m on either side. The two sectors share a single surface and shoreline. The change to ordinary regional terrain now falls outside this print.

## Evidence and interpretation

- PNOA orthophotography © IGN/CNIG, CC BY 4.0. The [western cutout](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&SRS=EPSG:25829&BBOX=648700,4823880,649100,4824140&WIDTH=2400&HEIGHT=1560&FORMAT=image/jpeg) and [eastern cutout](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&SRS=EPSG:25829&BBOX=649000,4823900,649420,4824200&WIDTH=2100&HEIGHT=1500&FORMAT=image/jpeg) guide the plan outlines. The [wider orthophoto](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&SRS=EPSG:25829&BBOX=648720,4823750,649430,4824200&WIDTH=1420&HEIGHT=900&FORMAT=image/jpeg) informs the grassland extent.
- MDT2 PNOA 2009–10 © Xunta de Galicia, Instituto de Estudos do Territorio, CC BY 4.0. `mdt.f32` stores the [height raster](https://ideg.xunta.gal/servizos/rest/services/Elevacions/Mdt2_PNOA09_10/ImageServer/exportImage?bbox=648600%2C4823660%2C649560%2C4824360&bboxSR=25829&imageSR=25829&format=tiff&pixelType=F32&size=480%2C350&interpolation=RSP_NearestNeighbor&f=image) as 480 × 350 little-endian Float32 values from the northwest. The first pixel centre is (648601, 4824359) m in ETRS89 / UTM zone 29N. Steps are +2 m east and −2 m north.
- The [municipal map](https://caminodesantiago.ribadeo.gal/descargas/XNatural.pdf#page=7), [geology guide](https://amarinalucense.gal/es/playa-de-as-catedrais-geoturismo), [geological study](https://www.iux.es/pdf/Estudio_Catedrais.pdf#page=49) and [IGME inventory](https://info.igme.es/ielig/LIGInfo.aspx?Codigo=AL014) give context for the passages and rock structure.

The exposed sand, tide line, joints, strata, undercuts and arch soffits are interpreted for printing. The open depressions have recessed floors. No unobserved tunnels are inferred. Finer mesh sampling does not improve the 2 m survey accuracy. Do not use the model to navigate or measure clearances.

## Reproduction

Run each command separately from the repository root with dependencies installed. Omitting `--wide` rebuilds r2.

```sh
node scripts/generate-as-catedrais.mjs --wide
node scripts/generate-as-catedrais.mjs --wide --cutter
python scripts/render-thumbnail.py models/praia-das-catedrais/r3/print.glb --camera -0.37 0.62 -0.94 --light -0.67 0.74 -0.30
```

[Surface definition](coast.mjs) coordinates are offsets from (649000, 4824000) m. The mesh frame is rotated 13.20608288° north of UTM east, corresponding to 12° in the local map frame. Marching cubes sample the shared field at 0.625 m horizontally and 0.24 m vertically. Both simplified GLBs have 32-bit indices.

| Asset | Purpose | Triangles | Bytes |
| --- | --- | ---: | ---: |
| `print.glb` | Gallery solid with a flat underside, shifted up by 2.56 m | 182,000 | 3,276,896 |
| `cutter.glb` | Air volume to subtract at absolute Alicante elevations | 164,000 | 2,952,908 |
| `terrain.json` | 201 × 81 support grid at 3.5 m and exposed shoreline | — | 88,425 |

Relleu Obert uses the terrain and cutter together. The catalogue's `landform.coast` profile separates sand, sea, paths, vegetation and rock in the full landscape mode. The approximate rock contact is 1.40 m above the datum. Isolated lower fragments can share the sand colour. A 10.5 m grassland threshold and a textured skin represent the meadow. The gallery mesh is a single solid.

## Local checks

- The [solid audit](audit.json) and [cutter audit](cutter-audit.json) record two closed, positive-volume meshes, each with three handles. The solid audit includes ten western height checks for the stacks, promontory, sandy gaps, beach and recessed floors.
- Relleu Obert 0.25.25 applied the model in both selections above. Nine sightlines passed through each of the three arches in each selection. The wider landscape also passed the ten western probes. The five material meshes and both split pieces passed the solid audit. The change in volume after splitting was below 0.0001% in both tests. These are geometry checks, not a physical print test.
