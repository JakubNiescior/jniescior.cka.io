# Study site

Lore extracted from the repository's mind: a small, editable practice bank and Linux command reference.

This is a phone-first static study site. The quiz offers a category selector, domain filters, shuffled practice, review of missed answers, and browser-local progress. The separate [commands page](commands.html) explains Linux utilities, files and boot parameters; question cards link to relevant entries.

## What is included

- **CKA exam:** the existing 100-question practice bank, migrated without changing its question content.
- **Linux sysadmin (LPIC-1 101 topics):** 29 independently rewritten, sourced questions covering selected [LPI 101-500 objectives](https://learning.lpi.org/en/learning-materials/101-500/). This is not a complete LPIC-1 syllabus or an official exam bank.
- Linux domains: boot/init, hardware/devices, package management, disks/LVM/filesystems, and shared libraries. Linux domain weights are unspecified (`null`), not exam weighting claims.
- Owner question 27, about Windows NT Safe Mode, is excluded. Linux IDs retain the original numbers, so `lnx-027` is intentionally absent.
- Historical SysVinit, Upstart, GRUB Legacy and original YUM material is explicitly labelled. Do not apply legacy instructions to a modern system without checking its documentation.

The site has no application build step, package installation or backend. Serve the plain HTML, CSS, JavaScript and JSON files over HTTP(S). Opening `index.html` with `file://` is not supported because browsers restrict JSON loading. Progress stays in that browser's local storage; it is not an account, a backup or synchronized across devices.

> **Psionic warning:** A public study site is not a production runbook. Command examples are source-checked illustrations, not evidence of execution on a particular distribution. Reboot, GRUB, package and storage changes belong on disposable lab hosts. Back up needed data and verify targets before changing storage. The site itself executes no Linux commands. Never upload secrets, private lab addresses or credentials.

## Publish on GitHub Pages using the web interface

You need write access to the repository and permission to configure Pages. These steps publish the site publicly; perform them only when ready to publish its content.

1. Create or open the GitHub repository you want to use. For a normal project site, choose any repository name allowed by your account.
2. Open the repository's **Code** tab. Select **Add file → Upload files**.
3. From the delivered folder, upload its **contents**, not the enclosing `study-site` folder and not a ZIP archive. Include the `data` folder with its subfolders. The repository root should look like this:

   ```text
   index.html
   app.js
   styles.css
   commands.html
   commands.js
   README.md
   ADDING-QUESTIONS.md
   data/
     categories.json
     commands.json
     cka/index.json
     cka/<domain>.json
     linux/index.json
     linux/<domain>.json
   ```

4. Check the upload list: `index.html` must be at the repository root, not `study-site/index.html`. Preserve lowercase names and nested paths. GitHub's web uploader accepts at most 100 files per upload; upload larger banks in batches if necessary.
5. Commit the upload to the branch you will publish, for example `main`. If branch protection requires a pull request, use the permitted branch/PR workflow and merge before publishing.
6. Open **Settings → Pages**. Under **Build and deployment**, select **Deploy from a branch**. Choose your publishing branch and **/(root)**, then **Save**.
7. Wait for GitHub's Pages deployment to finish. Check the repository's **Actions** tab if it fails. The application needs no build, but GitHub still runs its deployment workflow.
8. Open the exact site URL displayed in **Settings → Pages**, normally `https://<user>.github.io/<repo>/`. Select both categories and open the commands page. Test on a phone or a 390 px browser viewport.

All application asset/data links are relative so a project-site subpath works. Do not replace them with root-relative paths such as `/data/categories.json`.

## Update an existing site

1. For question changes, follow [Adding questions](ADDING-QUESTIONS.md). For a replacement delivery, upload the changed files at the same repository paths; upload **contents**, not another wrapper directory.
2. Publish changes to the branch selected in Pages settings. Review multi-file changes together before merging; a category manifest must not point to a missing file.
3. Check the Pages deployment in **Actions**, then reload the deployed site. Use a hard refresh if cached assets are stale.
4. Check the changed category/domain, grade a changed question, and follow one command link. Existing question IDs should be retained for the same learning item because progress is associated with IDs. New learning items need new IDs.

Existing saved question order is preserved across updates, including an older domain-grouped order or an intentional shuffle. A fresh browser origin uses numeric question-ID order. To adopt that order in an existing browser, select the category and use **Reset progress**. Confirm only if you are willing to clear that category's saved progress and misses; other categories are not reset.

## Troubleshoot

- **404 at the site root:** confirm the selected Pages branch/folder and that `index.html` is directly in it.
- **A named JSON load/parse error:** inspect that exact file and its manifest path; check quotes, commas, brackets and filename case. GitHub's edit preview is not a JSON validator.
- **A new category/domain is absent:** check `data/categories.json`, its category index, and the referenced domain array. Commit the whole dependency chain.
- **A missing command link:** add the referenced command ID to `data/commands.json` or correct the question's reference; IDs are case-sensitive.
- **Progress differs on another device:** browser-local storage is separate. It can also be erased by clearing site data or using private browsing.

## Sources and editing reference

Question and command records include their own primary-source links. The JSON files are the content sources; there is no generated documentation output to edit.

- [Adding questions, domains and categories](ADDING-QUESTIONS.md)
- [GitHub: upload files](https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository)
- [GitHub: configure the Pages publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
