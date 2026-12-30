# ExtrudeKit

[Open the editor](https://extrudekit.draftship.dev/#editor) · [Türkçe](https://extrudekit.draftship.dev/tr/) · [License](LICENSE)

ExtrudeKit generates **3D-printable T-slot profiles and connectors** in the browser. Start with a blank parts list. Choose a section, change dimensions on the canvas, and fit each piece to the build volume. The target is an inexpensive plastic mock-up of a frame.

## Try a complete project

Open **Project → Frame builder**, then add the default 400 × 300 mm kit. This adds two 400 mm rails, two 260 mm rails, four L plates, twelve M5 T-bolts and twelve threaded nuts. **Export → 3MF · Project plates with quantities** packs the parts across numbered plates. Check the BOM before printing. Printer dimensions and edge margin are shared across the project. The frame builder supports 2020, 3030 and 4040 sections. The batch STL bundle contains one set per line, with repeat counts in the folder names.

1. Print a fit test using the intended filament and orientation. Slide the T-heads into the 6 mm slots from the ends before closing the frame.
2. Assemble the two long rails. The plugs extend the print length but seat inside the next segment. Place the 260 mm rails between the long rails to obtain the 300 mm outer height.
3. Align one L plate over each corner. The two holes on one arm attach to the continuous rail. The third attaches to the inner rail. Thread a nut onto each T-bolt by hand. Use a matching washer or collar instead for the two pin options.
4. Save the JSON to keep the project. Changes stay in the tab until exported. Undo and redo work with Ctrl/Cmd Z, Ctrl/Cmd Shift Z and Ctrl/Cmd Y.

## Frame connectors and metric hardware

Use **Fit test · 3MF** in Frame builder to export one short rail, one L plate and one fastener pair. The sample uses the selected fit without adding a frame. Each corner of the full frame takes three pairs. Select either member of an adjacent matching pair with the same quantity and use **Change both parts** to convert an existing project. Previous JSON projects keep smooth pins until converted. Re-export after editing.

| Frame | Mouth | Custom T-bolt | Nut radial offset | Under-head length |
| --- | --- | --- | --- | --- |
| 2020 | 6 mm | M5 × 0.8 | 0.15 mm | 12 mm |
| 3030 | 8 mm | M6 × 1 | 0.20 mm | 14 mm |
| 4040 | 10 mm | M8 × 1.25 | 0.20 mm | 20 mm |

- **Threaded** uses matching right-handed helices. Offset moves only the nut's internal surface outwards. Zero selects nominal geometry. A 0.15 mm radial offset enlarges the diameter by 0.30 mm. Calibrate before a full build. The rectangular anti-rotation head is specific to the generated rail.
- **Snap-fit** uses two split arms and a washer. Push the flared entrance over the hooks. More neck clearance reduces retention.
- **Press-fit** uses a tapered lead on the smooth pin and a chamfered collar. Default diametral interference is 0.10 mm. Zero gives a line-to-line fit. A negative value adds clearance.

**Part library → Metric bolts & nuts** includes M3, M4, M5, M6, M8, M10 and M12. Choose the head type, diameter and length, then add a matching nut. Length includes the head for countersunk screws and excludes it for other screws. The CSV lists pitch, dimension reference, commercial length and fit. STL and 3MF contain actual threads. DXF shows only the base contour. Check the recess bridge and thread detail in the layer preview, particularly for small sizes.

Nominal references for the [generator](src/fasteners.js) include [metric thread dimensions](https://www.roymech.co.uk/Useful_Tables/Screws/Thread_tol.html), [ISO 4017 hex heads](https://www.ugatu.com/media/uploads/pdf/fichas-tecnicas/ISO_4017_DIN_933.pdf), [ISO 4762 socket caps and legacy ISO 10642:1998 countersunk heads](https://www.roymech.co.uk/Useful_Tables/Screws/cap_screws.htm) and [ISO 4032 nuts](https://linkiewicz.edu.pl/Content/pdf/materialy/pzk/Dane-do-zada%C5%84-2021L-sruba-nakretka-4032.pdf). These are simplified full-thread prototypes. The 60° flank model uses flat root approximations, entry tapers and adjustable internal clearance. Head fillets, tolerance classes, thread runout and material grades are outside this model. No ISO certification, metal hardware compatibility or structural performance is implied.

## What the geometry means

- The catalogue includes 44 nominal T-slot sizes, V profiles, radius and bevel shapes, surface panels, sliding tracks, conveyor guides, slot accessories and plates. The 15 to 180 mm families include 20, 25, 30, 35, 40, 45, 50, 60, 80, 90, 100 and 135. See [the parametric catalogue](src/catalog.js) and the [section generator](src/geometry.js).
- Dimensions are nominal prototype choices. Product families and slot widths were informed by the Doğuş Kalıp [6 mm](https://www.doguskalip.com.tr/Urunler/48/6-kanal-sigma-profiller), [8 mm](https://www.doguskalip.com.tr/Urunler/49/8-kanal-sigma-profiller) and [10 mm](https://www.doguskalip.com.tr/Urunler/50/10-kanal-sigma-profiller) catalogues. Geometry is independently generated. No OEM fit, certification or complete vendor coverage is implied. Hardware codes 5/6, 8 and 10 use reference pitches of 20, 30 and 40 mm respectively. For other pitches check the cavity, edge distance and lip manually. Nut blanks have a pilot hole without threads.
- Build volume defaults to [Snapmaker U1](https://wiki.snapmaker.com/en/FAQ/u1) at 270 × 270 × 270 mm. The 5 mm margin applies to each XY edge and the upper Z limit. Supports, brim and excluded bed areas must be checked in your slicer.
- The default 1,000 mm example produces 250 mm bodies with three 10 mm integral plugs. The hex plug and loose dowel align the sections. The snap uses flexible arms. Radial clearance is per side. Socket depth includes an extra 0.35 mm. The [slicer joint types](https://help.prusa3d.com/article/cut-tool_1779) are implemented in mesh geometry. No editable slicer history or G-code is included.
- DXF outputs the base contour as closed polylines in mm. Section properties use polygon integration and centroidal axes. Area is in mm², moments in mm⁴ and volume in mm³ in the JSON. Volume uses the printed mesh for one set, including joint parts. No infill, material strength, load or deflection prediction is made.
- **For non-structural prototypes only.** Physical fit and durability have not been tested. Check every fit before use. Printed PLA must not be relied on for load-bearing, overhead, protective or moving machine parts.

## Self-host

Node 22 or newer and npm are sufficient. The distribution includes all engineering features under MIT. No subscription or external service is required for self-hosting.

```sh
npm ci
npm test
npm run build
npm start
```

The service listens on http://127.0.0.1:3460. Offline English and Turkish HTML builds are generated in `dist/`. The Node service provides routes, sitemap and the source download. Set `PUBLIC_URL` to a public HTTPS origin at build time **and** runtime for indexable pages, canonical URLs and language alternates. Private builds disable indexing.

Docker Compose uses `docker compose up --build -d` and binds the same loopback port. Optional values are listed in [.env.example](.env.example). For systemd, [deploy/release.sh](deploy/release.sh) exports a committed Git revision, tests and bundles it, then switches the current release under /opt/extrudekit. Set DEPLOY_HOST, PUBLIC_URL and optionally DEPLOY_KEY. DRY_RUN=1 stops before uploading. The sample unit expects Node at /opt/node/bin/node and an optional root-controlled /etc/extrudekit.env. A health check runs at /api/health. Adapt the example tunnel rule to an existing Cloudflare Tunnel and validate the full configuration before applying it. The deployment script leaves tunnel routing untouched.

## Optional hosted billing

The default installation runs with billing off. The hosted plan is proposed at USD 3 per month. To configure an independent paid service, create a recurring Polar product with a dedicated [license key benefit](https://polar.sh/docs/features/benefits/validate-license-keys) without device limits, a matching [checkout link](https://polar.sh/docs/features/checkout/links) and a portal link. Configure the organization ID, benefit ID, checkout and portal URLs. Use BILLING_MODE=polar with POLAR_SERVER=sandbox for testing and production for real customers. Hosted mode requires HTTPS. The price displayed on the page must match the product. Never copy production keys to a public repository.

A purchase opens on Polar. License verification checks organization, benefit, grant and expiry using Polar's customer portal endpoint. Access is cached in an in-memory, HTTP-only secure session for at most eight hours. A restart clears sessions. Expired or revoked licenses need revalidation by the end of that interval. Hosted analysis, DXF and batch STL processing send the selected geometry parameters to the server for that operation. No customer projects or raw license keys are saved by the application. Local exports and the offline version run in the browser.

## Development

Core tests cover mesh closure, volume, profile variants, joints, build axes, plate packing, JSON import, history and mocked Polar validation. Production purchase flows and printed hardware must be tested independently. The distribution includes third-party license notices. Contributions can add a catalogue entry, extend the shared geometry and add tests before opening a pull request.
