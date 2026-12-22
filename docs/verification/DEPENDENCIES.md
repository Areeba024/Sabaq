# Dependency upgrade verification

The starting point was commit 4314afe on main. The baseline audit reported three critical and three high package findings. The [updated npm audit](audit.json) reports zero. No forced audit remediation or model download was used.

|Package|Before|After|
|---|---|---|
|Mongoose|8.24.15|9.13.6|
|mongodb-memory-server-core|10.4.3|12.1.0|
|MongoDB driver|6.22.0 override|7.9.1 via Mongoose and 7.10.1 via the test runner|
|Sharp|0.34.5|0.35.6|
|Transformers.js|3.7.2|4.3.2|
|ONNX Runtime Node|1.21.0|1.30.0|

The old tar dependency is absent. Database updates explicitly request the post-update document. The [Mongoose migration guide](https://mongoosejs.com/docs/migrating_to_9.html) covers compatibility changes.

## Results on Windows with Node 26.15.1

- Clean offline npm ci in an empty temporary directory using the manifests, cached packages and ONNXRUNTIME_NODE_INSTALL=skip passed. Imports of all four direct upgrades succeeded.
- [27 Node tests](final-0.txt) passed on isolated MongoDB 9.0.9. This includes booking races, screening, image decoding, private certificates, mail and the local workflow stub.
- [Build](final-1.txt), [browser and accessibility checks](final-2.txt) and [loopback mailbox journey](email-browser.md) passed. Browser screenshots went to a temporary folder to preserve the submitted images.
- Compared three 384-dimensional MiniLM outputs with the previous runtime. Cosine similarities were 0.996415, 0.999998 and 1.000000 (rounded). The first missed an exploratory 0.999 threshold. Basic, extended and full graph optimization gave similar results. Numerical parity is incomplete. The unchanged ranking test still selected Aisha for the Urdu Tajweed query and the stored answer, source and screening tests passed. Borderline scores could change. No scoring thresholds were adjusted.
