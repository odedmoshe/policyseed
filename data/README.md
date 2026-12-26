# Open data on vendor security

Twelve files on what software companies promise, what large buyers demand and what the law asks for, read from public
documents. They are the data behind pages of [policyseed.io](https://policyseed.io). Every value that comes from a
document has the address of that document and, in most files, the words it was read from.

| Files | What is in them | Read | Page |
|---|---|---|---|
| `dpa-benchmark.csv`, `.json` | What 71 software companies promise in their public data processing agreements: breach notice, new subprocessors, deletion, audits | 2026-12-23 | [DPA benchmark](https://policyseed.io/dpa-benchmark) |
| `supplier-requirements-benchmark.csv`, `.json` | What 36 organizations ask of their suppliers on ten points, such as incident notice, patching and penetration tests | 2026-12-24 | [Supplier requirements](https://policyseed.io/supplier-requirements-benchmark) |
| `vendor-risk-register.csv`, `.json` | What 161 software vendors say about their SOC 2 report and their data processing agreement | in each row | [Vendor risk register](https://policyseed.io/vendor-risk-register) |
| `fourth-party-risk.json` | 162 suppliers that stand behind 111 software vendors, from the vendors' public lists of subprocessors | in each list | [Fourth parties](https://policyseed.io/fourth-party-risk) |
| `state-privacy-laws.csv`, `.json` | What the privacy laws of 23 US states want in a contract between a company and its vendor | 2026-12-23 | [Data processing agreement](https://policyseed.io/data-processing-agreement) |
| `compliance-calendar.json` | 28 rules with their start dates and sources, and six drafts and plans to watch | 2026-12-23 | [Compliance calendar](https://policyseed.io/compliance-calendar) |
| `vendor-security-statistics.csv`, `.json` | Fourteen questions, each with a count from the files above | 2026-12-24 | [Statistics](https://policyseed.io/vendor-security-statistics) |

The pages have the current version. The files here are a copy with a date, so that a citation keeps pointing to the same
numbers. Zenodo stores each copy: DOI [10.5281/zenodo.25666380](https://doi.org/10.5281/zenodo.25666380) is the one of
December 2026, and [10.5281/zenodo.25666379](https://doi.org/10.5281/zenodo.25666379) leads to the newest one.

## How the data was made

- A document is in the data when it could be opened at a public address, without a login, on the day it was read.
- Each value was read in the document and noted with the sentence it comes from. A script fetches the pages again every
  Monday and reports a sentence that is gone.
- An empty field means "not found" or "not read". It does not mean that a company has no such term.

## Limits

- **Not a random sample.** Write "of 71 software companies", not "of all software companies".
- A negotiated contract, or another document of the same company, can say something else.
- Laws and terms change. Look at the source before you rely on a value. This is not legal advice.

## License and citation

The compilation is under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/): use it for
anything, name the source and link to it. The quoted sentences belong to the companies, organizations and legislatures
that wrote them. The rest of this repository stays under Apache-2.0.

> Moshe, O. (2026). *Policyseed: open data on vendor security, and SOC 2 policy templates*
> (data-2026-12) [Data set]. Zenodo. https://doi.org/10.5281/zenodo.25666380

A mistake, or a company that changed its terms? [Open an issue](https://github.com/odedmoshe/policyseed/issues) with a
link to the document.
