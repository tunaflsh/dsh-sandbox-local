# Deployment status (workspace)

> Local-only record moved out of `AGENTS.md` on 2026-11-19. Untracked; not part of the repository history.
> Branch state at move: `main` `833191db`; `feat/permission-preset-configs` `a96eeb71`;
> `fix/unset-env-noop` `01d3e94a` (on `upstream/main`); `feat/host-pid` `eb734616` (separate, another agent).

Single status/sync record for the DSH sandbox-hardening deployment; keep it current when installed versions,
artifact paths, the bundle enabled state, branch SHAs, or GPU verification change. The workspace root
`/home/tunaflsh/dsh/dsh-sandbox-local` **is** this repo. `.local/` is untracked (not ignored). `AGENTS.md` holds
only the agent instructions; this file is the local deployment log.

## Current state (last synced 2026-11-28)

- DSH runtime: **0.2.3-alpha.2** (`/opt/dsh-desktop-linux-bin/resources/app/dsh/`).
- Workspace relocated to `/home/tunaflsh/dsh/dsh-sandbox-local`; the profile dependency and the bundle's embedded
  capability path point there.
- `@morlay/sandbox-profile` is **enabled** in the desktop profile; `sandbox-local` is the active process sandbox
  and filesystem fence in `workspace-write`.
- Installed: **bundle 0.0.15**, **capability 0.0.17** (upstream version bump; dist exports; `engines.dsh` accepts
  `0.2.2-rc.3` and `0.2.3-alpha.2`; per-permission-preset `presets`, `dev` binds, per-preset `hostPid`). Built from
  `main` `ad0e47ad` and installed via `plugin_manager install_bundle` on 2026-11-28 13:15; the tool reported
  **applied, activation pending** in the background. Restart DSH if the running process still loads the old
  modules.
- GPU verified end-to-end: `nvidia-smi`, CUDA kernel launch, CUDA managed memory (UVM), and Vulkan enumeration of
  both the Intel iGPU and the NVIDIA GPU. All `dev` binds except `nvidia-caps` are present (the host has no
  `/dev/nvidia-caps`; optional on this Turing GPU).
- Sessions are intact (148 session dirs / 27 workspaces at the last check). A failed provider import does not
  delete sessions; it leaves `fs`/`sandbox` pending and the session list looks empty.
- Branches at the last sync: `main` is `8e5f1644` (the squashed root bundle wrapper with a HEAD `prepare` build;
  `origin/main` still has the pre-squash `31366924`, so this is 1 ahead / 2 behind until a force-with-lease push);
  the stack is `a8b61787` env → `13a53d4e` bwrap →
  `5ba1bdd5`/`5b09dec8` preset → `0985d6ba` device / `212608c4` hostPid, merged as
  `f70e7031`/`d25b24f0`. Source versions are `0.0.17` / `0.0.15`. The packaging commits are **main-only**;
  `feat/permission-preset-configs`, `feat/device-binds`, and `feat/host-pid` stay at their previous SHAs.
  `.local/` is untracked.

## Layout

- `.` — the repo/workspace root.
- `.local/artifacts/` — packed tarballs: current pair `0.0.15` bundle / `0.0.17` capability, rollback pair
  `0.0.14` bundle / `0.0.16` capability (plus the older alpha pairs).
- `.local/probes/` — `gpu-probe.py`, `cuda-probe.py`, `cuda-uvm-probe.py`.
- `.local/backup/` — `profile-20261111`, `profile-20261114-hostPid`, `profile-20261119`, `profile-20261128`
  (profile manifest, lockfile and old `@morlay` dirs from the respective installs). `/tmp/profile-20261113` holds
  the manifest, lockfile and both installed `@morlay` dirs from before the 0.0.16 install plus the pre-swap dirs
  (**tmpfs — lost on reboot**).
- `.local/DEPLOYMENT.md` — this file (local-only deployment log).

## Installed profile

Profile: `/home/tunaflsh/.config/dsh/profiles/desktop`.

```text
bundles: … "@morlay/sandbox-profile"
dependency: file:/home/tunaflsh/dsh/dsh-sandbox-local/.local/artifacts/morlay-sandbox-profile-0.0.15.tgz
installed:  @morlay/sandbox-profile 0.0.15
            @morlay/dsh-sandbox-local 0.0.17
```

### Local install/update rule (2026-11-19)

- **Use `plugin_manager install_bundle`** with the bundle tarball's `file:` source to install or update this bundle.
  The `dsh-safe-plugin-manager` plugin patches `install_bundle` to stage the change without a mid-call
  recomposition, so it is safe while DSH is running.
- **The `main` branch is a root bundle wrapper** (`8e5f1644`): `https://github.com/tunaflsh/dsh-sandbox-local`
  installs as bundle `dsh-plugin` once `main` is pushed. Its `prepare` script generates the dts tree, builds the
  capability and bundle from HEAD, and stages `@morlay/dsh-sandbox-local` for `bundleDependencies`; nothing is
  committed as a snapshot. The installer must install devDependencies and allow the prepare build script, or the
  install fails. DSH's safe installer runs `pnpm add` **without** `--ignore-scripts`; pnpm 11's `allowBuilds`
  policy blocks the git-hosted `prepare` until approved, reports `pendingBuilds`, and retries with
  `approvedBuilds` (or `runScripts: true`). **Current blocker (2026-11-28):** a raw GitHub HEAD install fails in
  pnpm's git prepare because `vendor/deepseek-harness` is a 514 MB nested repo ignored by
  `vendor/.gitignore`; the codeload tarball lacks its patches and workspace, so pnpm install fails with
  `ERR_PNPM_PATCH_NOT_FOUND`. Do not use the HEAD prepare path until the vendor/build strategy changes; use a
  CI-built release or the tarball. Do **not** install it alongside `@morlay/sandbox-profile` (duplicate
  `sandbox-local`/override rows); remove/disable the existing bundle or use a fresh profile. Feature branches do
  not carry this wrapper; install their packed tarballs instead.
- Activation continues in the background; a DSH restart is still what loads the new capability/bundle modules into
  the running process.
- **Enable/disable/remove/recompose still require DSH stopped**; only install/update uses the safe path.
- A local shell install (`pnpm install` in the profile) needs writes under
  `/home/tunaflsh/.config/dsh/profiles/desktop`; the workspace sandbox denies them. Prefer `install_bundle`.

The profile's `cordis.patch.yml` (`sandbox-local.access`) owns the policy:

```yaml
      - -- {{ env.XDG_RUNTIME_DIR }}/gnupg
      - -- {{ env.SSH_AUTH_SOCK }}
      - -- /run/docker.sock
      - -- /run/podman/podman.sock
      - -- /run/containerd/containerd.sock
      - -- /run/libvirt/libvirt-sock
      - rw /tmp
      - dev /dev/dri
      - dev /dev/nvidiactl
      - dev /dev/nvidia0
      - dev /dev/nvidia-uvm
      - dev /dev/nvidia-uvm-tools
      - dev /dev/nvidia-modeset
      - dev /dev/nvidia-caps
```

The bundle tarball's `package.json` dependency is an **absolute** `file:` path to the capability tarball. If the
artifacts move, repack the bundle with the new path, reinstall, and update this file.

## Environment quirks (agents)

- **`systemctl --user` does not use the private socket under bwrap.** Default calls fail with
  `Failed to connect to user scope bus via local transport: No data available` (the manager PID is outside the
  sandbox PID namespace). Use the session bus instead:

  ```sh
  env -u XDG_RUNTIME_DIR \
    DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/1000/bus \
    systemctl --user is-system-running
  ```

  or `busctl --user`. Outside bwrap the default works. Alternatively, `hostPid: true` (globally, or on the
  session's preset via `presets.<name>.hostPid: true`) makes bwrap share the caller's PID namespace, so the
  default socket works too (an explicit isolation opt-out; see the plugin README and its PID-namespace ADR).
- **`dev` binds only apply when the morlay plugin is active.** The official sandbox ignores `dev` entries; check
  `ps -o args= -p 1` for `--dev-bind-try` before blaming the policy.
- **GPU probes** (from the repo root): `nvidia-smi -L`, `python3 .local/probes/cuda-probe.py`,
  `python3 .local/probes/cuda-uvm-probe.py`, `vulkaninfo --summary | grep deviceName`.
- `pnpm` commands need the package-manager store; under `workspace-write` they fail with
  `ERR_PNPM_STORE_DIR_OPEN_OPERATION_LOCK`. **Escalate the same command**; do not switch to `npm`.

## Packaging rules

- Use **pnpm pack/publish** (it applies `publishConfig.exports`). `npm pack` leaves `exports` pointing at
  `./src/index.ts`; rc.1 then fails with `ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING`, `sandbox-local` never
  registers, and the session list appears empty.
- If npm is unavoidable, pack a staging copy whose `package.json` has `exports` set to the
  `publishConfig.exports` mapping and its `workspace:` specs rewritten/removed; verify the tarball.
- Install/update the bundle with `plugin_manager install_bundle`; the safe-plugin-manager patch stages it without
  a mid-call recomposition. Enable/disable/remove/recompose only with DSH **stopped**; the live recomposition
  deadlocks the app (`package.json.lock`, `TOOL_OUTCOME_UNKNOWN`).
- A plugin version mismatch is skipped by the loader (`skippedBundles` in `loadProfileDirectory`), not a crash.

## Build, package, install

```sh
cd /home/tunaflsh/dsh/dsh-sandbox-local

# Run local vitest directly (pnpm exec hits the store lock).
./node_modules/.bin/vitest run packages/sandbox/dsh-sandbox-local

# Build the capability directly; the bundle config needs TS transpilation — no tsx in the repo, use the oxc hook.
(cd packages/sandbox/dsh-sandbox-local && ../../../node_modules/.bin/tsdown)
(cd packages/bundles/sandbox-profile && \
  NODE_OPTIONS="--import /home/tunaflsh/dsh/dsh-sandbox-local/packages/boot/dsh-oxc-node/register.mjs" \
  ../../../node_modules/.bin/tsdown)
```

Pack into `.local/artifacts/`; `pnpm pack` itself does not need a writable store as long as pnpm's
package-manager-version switching is off:

```sh
PNPM_MANAGE_PACKAGE_MANAGER_VERSIONS=false pnpm pack --ignore-scripts --pack-destination ../../../.local/artifacts
```

Then repack the bundle from a staging copy whose `@morlay/dsh-sandbox-local` dependency is the new absolute
`file:` path (the published manifest shape: dist exports, no `workspace:` specs). Before installing, verify:

```sh
tar -xzOf .local/artifacts/morlay-dsh-sandbox-local-0.0.16.tgz package/package.json \
  | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).exports["."].default))'
# must print ./dist/index.mjs
```

Install the profile with DSH stopped:

```sh
cd /home/tunaflsh/.config/dsh/profiles/desktop
pnpm install --force --no-frozen-lockfile
```

For a local-tarball-only version change, a **delta install** avoids rewriting `node_modules` (take a snapshot under
`.local/backup/` first): update the profile manifest, run
`pnpm install --lockfile-only --offline --no-frozen-lockfile --ignore-scripts` (needs profile write access;
escalate), then rename the two unpacked tarball trees into `node_modules/@morlay/`. The running process keeps the
old modules; only a restart activates the new pair.

Then start DSH, confirm `loadProfileDirectory()` reports no skipped bundles and the morlay layer, and run the GPU
probes. Keep the artifact pair at its recorded paths; the old pair is the rollback.

## Known issues

1. **Install/update is safe via `plugin_manager install_bundle`; enable/disable/remove still deadlock** — the
   safe-plugin-manager patch stages `install_bundle` without a mid-call recomposition. For enable/disable/remove,
   quit DSH, edit the profile, start it. A delta file swap under a running host does not deadlock; only a restart
   activates it.
2. **Local link installs do not install workspace dependencies** — use a packed tarball with a resolvable
   `file:` dependency.
3. **Bundle-side defaults are dangerous** — deployment rules belong in the profile.
4. **`npm pack` drops `publishConfig.exports`** — dist exports are mandatory; verify before install.
5. **`pnpm install` needs a writable store** — escalate it. `pnpm pack` does not, with
   `PNPM_MANAGE_PACKAGE_MANAGER_VERSIONS=false`; the npm fallback produced the broken 0.0.17 artifact.
6. **A failed provider import mimics lost sessions** — check `fs`/`sandbox` pending and the loader's
   `skippedBundles`; session data on disk is intact.
7. **`pkexec`/`sudo` (setuid) fail inside sandboxed presets; a polkit root helper can still work** — bwrap itself
   sets `NoNewPrivs: 1` (rc.5's `bwrapProfileArgs` contains no such flag), drops effective capabilities to 0, and
   unmaps host root, so root-owned setuid binaries appear
   owned by `nobody`: `pkexec` says "must be setuid root", and `sudo` says the no-new-privileges flag prevents it.
   The system bus is reachable and `polkitd`/`org.freedesktop.PolicyKit1` is present; a polkit-authorized helper
   that runs outside bwrap can still prompt and perform the operation (the earlier install/`.set_pl_both.sh`
   path). From inside the sandbox, reach polkit through systemd:
   `systemd-run --system --wait --pipe --collect --unit="dsh-root-$(date +%s)" /path/to/cmd …` — systemd's
   `manage-units` action is polkit-authorized, prompts on the desktop when needed, and runs the command as root
   outside bwrap (verified: `id -u` → 0). `systemd-run` is not setuid. To run `pkexec`/`sudo` themselves, use the
   `danger-full-access` preset or run outside DSH; `hostPid` does not help.
