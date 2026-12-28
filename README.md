&nbsp;

<p align="center">
  <img 
    style="width: 40%;"
    src="assets/banner.svg"/>
</p>

<p align="center">
  <img alt="GitHub Release" src="https://img.shields.io/github/v/release/katzper-michno/paper-vault?style=flat-square&label=latest%20release&color=purple">
  <img alt="GitHub License" src="https://img.shields.io/github/license/katzper-michno/paper-vault?style=flat-square&color=red"/>
</p>

<p align="center"><b>A local database of research papers, maintained with the LLM of your choice</b></p>

&nbsp;

## ⚠️ Limitations

This might change in the future (perhaps not), but currently `paper-vault` **does not work on Windows**. Linux and macOS should be fine.

## 📦 Dependencies

There is not a lot of dependencies. The two I'm aware of are `node` and `jq`. The former you can install according to the [official Node.js installation guide](https://nodejs.org/en/download). The latter is probably packaged for your system of choice.

```bash
# macOS
brew install jq

# Arch Linux
sudo pacman -S jq

# Debian/Ubuntu
sudo apt-get install -y jq
```

## ⚙️ Installation and usage

Currently `paper-vault` is not packaged with any package managers, so you have to use it directly from source.

```
git clone git@github.com:katzper-michno/paper-vault.git
cd paper-vault
chmod +x install.sh
./install.sh            # installation script should work out-of-the-box
pv                      # <-- run it!
```

By default, the binary is placed in `~/.local/bin` so make sure to add it to your `PATH`. You can modify where the binary is placed in `install.sh` script.

To uninstall `paper-vault` from your machine, run the `uninstall.sh` script.

## 🧩 Configuration

The installation script should create a basic configuration file in `~/.config/paper-vault/pv.config.json`. It will look more or less like this:

```json
{
  "BACKEND_PORT": "3001",
  "FRONTEND_PORT": "5173",
  "VAULT_PATH": "/path/to/cloned/repository/vault_example",
  "READONLY_SECRET": "",
  "READONLY_ALLOW_NOTES": "false",
  "READONLY_ALLOW_FILES": "false"
}
```

The `VAULT_PATH` stores the path to... your vault. By default, it will be set to an example vault in `vault_example`, but you are free to create your own vault anywhere on your machine.

## 🤖 Adding papers with an LLM

A vault explains itself to any LLM. Next to `vault.json` there are two files:

- `AGENTS.md` describes the vault and how to change it. The app keeps it up to date.
- `RULES.md` says what a good entry and a good citation look like. It is yours to edit.

If your LLM can work with files on your computer (Claude Code, Codex, a local model in an agent, ...), tell it something like:

> Read /path/to/vault/AGENTS.md and follow it. Then add "On the power of unique 2-prover 1-round games" to the vault.

The **+ Add** button in the app writes this prompt for you. For a chat that can't reach your files it writes a longer prompt with the rules included, and you paste the reply back into the app.

To keep the vault consistent, ask your LLM to check it now and then, or have it do so on a schedule. The **Check** button lists what can be found without an LLM and gives you a prompt for the rest.

These commands work on the vault from a terminal, for you and for your LLM:

```bash
pv check                    # list all problems in the vault
pv list                     # list ids, years and titles
pv show <id>                # print one entry
pv add <file.json>          # add an entry
pv update <id> <file.json>  # change the given fields of an entry
pv migrate                  # convert a vault from the old format
```

If `pv` starts the app instead, run `install.sh` again to update the command.

## 🔒 Read-only mode

If you want to host your vault publicly (e.g. on your research page) so others can browse and search it without being able to change anything, set `READONLY_SECRET` to a private string of your choosing. Once set, anyone visiting the frontend without the right access code only gets read/search access - all write actions (adding, editing, deleting, attaching files) are hidden and, more importantly, rejected by the backend even if someone tries to call the API directly.

Visitors are shown a banner where they can enter the access code. On success, a cookie is stored in their browser so they don't have to re-enter it on every visit, and they get the same full access you have locally.

By default, personal notes and attached files are hidden from read-only visitors. You can opt into showing them with `READONLY_ALLOW_NOTES` and `READONLY_ALLOW_FILES` (set either to `"true"`) - with the latter enabled, read-only visitors can view/download attached files in their own browser. Open questions left by an LLM are never shown to them.

Leaving `READONLY_SECRET` empty (the default) disables read-only mode entirely - everyone gets full access, exactly as before this feature existed.

The backend only accepts browser requests from the local frontend. If you host the frontend at another address, set `ALLOWED_ORIGINS` in the config to that address, e.g. `"https://vault.example.com"` (separate several with commas).

## 💾 How the vault is stored

It is not much - just a `.json` file with directories for attached files. I think the best way to understand it is to look at the example in `vault_example`. The fields of an entry are described in [`AGENTS.md`](vault_template/AGENTS.md).

Only a title, authors and a year are required. The BibTeX is stored as text and exported exactly as it is.

Before each change the app copies `vault.json` to `.backups` in the vault, and keeps the last 50 copies.

Vaults made with version 0.2 or older have to be converted once. The app offers to do it when you open such a vault.

## 🤝 Feedback and contribution

I hope you like `paper-vault`, but if you find any bugs or have suggestions, go straight to [Issues](https://github.com/katzper-michno/paper-vault/issues) and let me know.

## 📋 License

`paper-vault` is licensed under the [MIT License](LICENSE).
