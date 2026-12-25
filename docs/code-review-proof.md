# Code review proof

A customer asks: "Is every code change reviewed by a second person?" This reusable workflow counts it in
your own GitHub and gives you a link with the result. The customer opens the link and needs no access to
your code. You cannot edit the numbers, and that is the point.

It is separate from the policy generator. You do not need `intake.yaml` or any policy for it.

## Quick start

<https://policyseed.io/code-review-proof> writes the file for you, with the current version filled in. Add it
to the default branch as `.github/workflows/code-review-proof.yml`. It looks like this:

```yaml
name: Code review proof

on:
  workflow_dispatch:

permissions: {}

jobs:
  proof:
    permissions:
      contents: read
      pull-requests: read
      id-token: write
    uses: odedmoshe/policyseed/.github/workflows/code-review-proof.yml@<commit id>
    with:
      days: 90
```

Then open **Actions**, choose **Code review proof** and press **Run workflow**. The summary of the run has
the result, the link and an answer for a questionnaire. Read the page before you send the link.

Use the full commit id, not a branch or a tag. The file then cannot change under you, and policyseed.io makes
links only for the versions it knows.

## Inputs and output

| Input | Default | What it does |
| --- | --- | --- |
| `days` | `90` | How many days to look back, 7 to 366 |
| `branch` | the default branch | The branch that your releases come from |
| `hide-repository` | `false` | Shows the customer your account on GitHub, but not the name of the repository |

The output `url` is the link.

## What is counted

- **Pull requests** whose commits reached the branch in this time and that are merged into this repository.
- **Approved by a second person:** the approval came from a person with write access who did not open the pull
  request, before the merge, and was not taken back. Approvals by apps and AI reviewers do not count. Approvals by
  people who have lost write access since then are not counted either, because GitHub does not say what access they
  had on that day.
- **Approved in the final version:** the approval was given on the last commit of the pull request.
- **Without a pull request:** commits that came with no merged pull request, automatic ones included.
- **GitHub's rule:** how many approvals a ruleset or a branch protection rule asks for, if the job can see one.

## What is sent, and what is kept

The job sends to policyseed.io the numbers, the names of the branch and the default branch, the dates, and the
token that GitHub signs for the run. The token names the repository, the workflow file and who started the run. No
code, no titles and no names of reviewers are sent. policyseed.io checks the token, puts the numbers, the
account, the branch and the repository (unless you hide it) into the link, and keeps nothing.

## Why a customer can believe it

GitHub signs a [token for the job](https://docs.github.com/en/actions/reference/security/oidc) that says which
workflow file ran, in which commit, in which repository, and whether on a machine of GitHub. The job asks for that
token with the SHA-256 hash of the numbers in it. A changed number, a changed file or a machine of your own is refused.

## What it does not prove

- That the person who approved a change read it well.
- That this repository is the one behind the product, or that two accounts are two people.
- What happened with commits whose date was changed by hand: Git lets the author set it, and the list goes by date.

## When it does not run

- Your organization allows only chosen actions: allow `odedmoshe/policyseed`.
- `id-token: write` is missing in the job that calls the workflow.
- It works on github.com. GitHub Enterprise Server and data residency (ghe.com) sign with keys that policyseed.io does
  not accept.
