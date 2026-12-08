import * as reactExports from 'react';
import { triggerBrowserDownload } from '../utils/libraryExporter';
import * as jsxRuntimeExports from 'react/jsx-runtime';
import { Check, Copy, Download, FileCode, GitBranch, Layers, Library, Package, ShieldCheck, Terminal, Upload, X } from 'lucide-react';

const DISTRO_MATRIX = [
  {
    distro: "Bazzite (Lead Focus)",
    family: "Fedora Atomic / Universal Blue Gaming",
    packageFile: "playnite-bazzite.flatpak (or PlayniteGemiZite-10.90.1-x86_64.AppImage)",
    packageFormat: ".flatpak",
    guiInstaller: "KDE Discover / Bazaar / GNOME Software / Gear Lever",
    isLead: true
  },
  {
    distro: "SteamOS (Steam Deck / Legion Go S)",
    family: "Immutable Arch Gaming (Valve)",
    packageFile: "playnite-bazzite.flatpak (or PlayniteGemiZite-10.90.1-x86_64.AppImage)",
    packageFormat: ".flatpak",
    guiInstaller: "KDE Discover (Desktop Mode) / Right-Click -> Add to Steam"
  },
  {
    distro: "Manjaro (KDE / GNOME / Xfce)",
    family: "Arch Linux Family",
    packageFile: "playnite-gemizite-10.90.1-1-any.pkg.tar.zst (or .flatpak / .AppImage)",
    packageFormat: ".pkg.tar.zst",
    guiInstaller: "Manjaro Pamac (Add/Remove Software) / KDE Discover / AppImageLauncher"
  },
  {
    distro: "CachyOS",
    family: "Arch Linux Gaming",
    packageFile: "playnite-gemizite-10.90.1-1-any.pkg.tar.zst (or .flatpak / .AppImage)",
    packageFormat: ".pkg.tar.zst",
    guiInstaller: "CachyOS PackageInstaller / Octopi / KDE Discover"
  },
  {
    distro: "Bluefin",
    family: "Universal Blue (GNOME Atomic)",
    packageFile: "playnite-bazzite.flatpak (or .AppImage)",
    packageFormat: ".flatpak",
    guiInstaller: "GNOME Software / Bazaar / Gear Lever"
  },
  {
    distro: "Aurora",
    family: "Universal Blue (KDE Atomic)",
    packageFile: "playnite-bazzite.flatpak (or .AppImage)",
    packageFormat: ".flatpak",
    guiInstaller: "KDE Discover / Bazaar / Gear Lever"
  },
  {
    distro: "Vanilla OS",
    family: "Immutable Debian / Vib / ABRoot",
    packageFile: "playnite-bazzite.flatpak (or .deb via APX / .AppImage)",
    packageFormat: ".flatpak",
    guiInstaller: "GNOME Software (Flatpak) / Apx GUI"
  },
  {
    distro: "Pop!_OS",
    family: "Debian / Ubuntu",
    packageFile: "playnite-gemizite_10.90.1_all.deb (or .AppImage / .flatpak)",
    packageFormat: ".deb",
    guiInstaller: "COSMIC Store / Pop!_Shop / Eddy"
  },
  {
    distro: "Ubuntu",
    family: "Debian / Ubuntu",
    packageFile: "playnite-gemizite_10.90.1_all.deb (or .AppImage)",
    packageFormat: ".deb",
    guiInstaller: "Ubuntu App Center / GNOME Software / GDebi"
  },
  {
    distro: "Linux Mint",
    family: "Debian / Ubuntu",
    packageFile: "playnite-gemizite_10.90.1_all.deb (or .flatpak / .AppImage)",
    packageFormat: ".deb",
    guiInstaller: "GDebi Package Installer / Mint Software Manager"
  },
  {
    distro: "Zorin OS",
    family: "Debian / Ubuntu",
    packageFile: "playnite-gemizite_10.90.1_all.deb (or .flatpak / .AppImage)",
    packageFormat: ".deb",
    guiInstaller: "GNOME Software / Zorin Software Store"
  },
  {
    distro: "PikaOS",
    family: "Debian / Ubuntu Gaming",
    packageFile: "playnite-gemizite_10.90.1_all.deb (or .flatpak / .AppImage)",
    packageFormat: ".deb",
    guiInstaller: "Pika Package Manager / KDE Discover / GDebi"
  },
  {
    distro: "Rhino Linux",
    family: "Ubuntu Rolling (Pacstall)",
    packageFile: "playnite-gemizite_10.90.1_all.deb (or .flatpak / .AppImage)",
    packageFormat: ".deb",
    guiInstaller: "GDebi / GNOME Software / Flatpak"
  },
  {
    distro: "MX Linux",
    family: "Debian Stable",
    packageFile: "playnite-gemizite_10.90.1_all.deb (or .AppImage)",
    packageFormat: ".deb",
    guiInstaller: "MX Package Installer / GDebi"
  },
  {
    distro: "Elementary OS",
    family: "Debian / Ubuntu",
    packageFile: "playnite-gemizite_10.90.1_all.deb (or .flatpak / .AppImage)",
    packageFormat: ".deb",
    guiInstaller: "Eddy / AppCenter (Flatpak)"
  },
  {
    distro: "Deepin",
    family: "Debian",
    packageFile: "playnite-gemizite_10.90.1_all.deb (or .AppImage)",
    packageFormat: ".deb",
    guiInstaller: "Deepin Package Installer"
  },
  {
    distro: "Linux Lite",
    family: "Debian / Ubuntu",
    packageFile: "playnite-gemizite_10.90.1_all.deb (or .AppImage)",
    packageFormat: ".deb",
    guiInstaller: "GDebi Package Installer"
  },
  {
    distro: "Fedora Workstation / KDE",
    family: "Fedora / RPM",
    packageFile: "playnite-gemizite-10.90.1-1.noarch.rpm (or .flatpak / .AppImage)",
    packageFormat: ".rpm",
    guiInstaller: "GNOME Software / KDE Discover"
  },
  {
    distro: "Nobara (Novara)",
    family: "Fedora Gaming / RPM",
    packageFile: "playnite-gemizite-10.90.1-1.noarch.rpm (or .flatpak / .AppImage)",
    packageFormat: ".rpm",
    guiInstaller: "Nobara Package Manager / KDE Discover / GNOME Software"
  },
  {
    distro: "Ultramarine Linux",
    family: "Fedora / RPM",
    packageFile: "playnite-gemizite-10.90.1-1.noarch.rpm (or .flatpak / .AppImage)",
    packageFormat: ".rpm",
    guiInstaller: "KDE Discover / GNOME Software"
  },
  {
    distro: "Rocky Linux",
    family: "RHEL / Enterprise RPM",
    packageFile: "playnite-gemizite-10.90.1-1.noarch.rpm (or .flatpak / .AppImage)",
    packageFormat: ".rpm",
    guiInstaller: "GNOME Software / KDE Discover"
  },
  {
    distro: "openSUSE (Tumbleweed / Leap / Kalpa)",
    family: "SUSE / RPM",
    packageFile: "playnite-gemizite-10.90.1-1.noarch.rpm (or .flatpak / .AppImage)",
    packageFormat: ".rpm",
    guiInstaller: "YaST Software / KDE Discover / GNOME Software"
  },
  {
    distro: "OpenMandriva (Lx / ROME)",
    family: "Mandriva / RPM",
    packageFile: "playnite-gemizite-10.90.1-1.noarch.rpm (or .flatpak / .AppImage)",
    packageFormat: ".rpm",
    guiInstaller: "DNFDrake / KDE Discover"
  },
  {
    distro: "Mageia",
    family: "Mandriva / RPM",
    packageFile: "playnite-gemizite-10.90.1-1.noarch.rpm (or .flatpak / .AppImage)",
    packageFormat: ".rpm",
    guiInstaller: "Rpmdrake / KDE Discover / GNOME Software"
  },
  {
    distro: "Universal Portable (All 23 Distros)",
    family: "Standalone Type-2 AppImage (x86_64)",
    packageFile: "PlayniteGemiZite-10.90.1-x86_64.AppImage",
    packageFormat: ".AppImage",
    guiInstaller: "Double-Click Run / Gear Lever / AppImageLauncher / Add to Steam"
  }
];
const GITHUB_ACTIONS_WORKFLOW_YML = `name: Build & Publish Bazzite & 23-Distro Linux Packages (.flatpak, .AppImage, .deb, .rpm, .pkg.tar.zst)

on:
  push:
    branches:
      - master
      - main
      - devel
      - 'devel*'
    tags:
      - 'v*'
  workflow_dispatch:

permissions:
  contents: write

jobs:
  build-linux-packages:
    name: Build GUI Installers (.flatpak, .AppImage, .deb, .rpm, .pkg.tar.zst)
    runs-on: ubuntu-latest

    steps:
      - name: Checkout Repository
        uses: actions/checkout@v4

      - name: Setup Node.js 22
        uses: actions/setup-node@v4
        with:
          node-version: '22'

      - name: Install Dependencies & Compile Production Web Bundle (dist/)
        run: |
          npm install
          npm run build

      - name: Install Flatpak, AppImage, RPM, Debian, and Zstd Packaging Toolchains
        run: |
          sudo apt-get update
          sudo apt-get install -y flatpak flatpak-builder rpm dpkg-dev zstd file desktop-file-utils curl
          flatpak remote-add --user --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo
          flatpak install --user -y flathub org.freedesktop.Platform//24.08 org.freedesktop.Sdk//24.08

      - name: Build Single-File Bazzite, SteamOS & Atomic Flatpak (playnite-bazzite.flatpak)
        run: |
          chmod +x flatpak/playnite-bazzite-launcher.sh
          flatpak-builder --user --force-clean --repo=/tmp/playnite-flatpak-repo /tmp/playnite-flatpak-build flatpak/link.playnite.PlayniteBazzite.yml
          flatpak build-bundle /tmp/playnite-flatpak-repo playnite-bazzite.flatpak link.playnite.PlayniteBazzite --runtime-repo=https://flathub.org/repo/flathub.flatpakrepo

      - name: Build Native GUI Packages (.AppImage, .deb, .rpm, .pkg.tar.zst) for 23 Linux Distros
        run: |
          chmod +x packaging/build-packages.sh packaging/playnite-gemizite-launcher.sh
          ./packaging/build-packages.sh

      - name: Upload All 5 Linux GUI Packages as Workflow Artifacts
        uses: actions/upload-artifact@v4
        with:
          name: playnite-gemizite-linux-packages
          path: |
            playnite-bazzite.flatpak
            PlayniteGemiZite-10.90.1-x86_64.AppImage
            playnite-gemizite_10.90.1_all.deb
            playnite-gemizite-10.90.1-1.noarch.rpm
            playnite-gemizite-10.90.1-1-any.pkg.tar.zst
          if-no-files-found: error

      - name: Publish .flatpak, .AppImage, .deb, .rpm, and .pkg.tar.zst to GitHub Releases
        uses: softprops/action-gh-release@v2
        with:
          tag_name: \${{ github.ref_type == 'tag' && github.ref_name || 'latest-flatpak' }}
          target_commitish: \${{ github.sha }}
          name: "PlayniteGemiZite (Bazzite Lead, SteamOS, Manjaro & 23-Distro Edition) — GUI Installers (.flatpak, .AppImage, .deb, .rpm, .pkg.tar.zst)"
          files: |
            playnite-bazzite.flatpak
            PlayniteGemiZite-10.90.1-x86_64.AppImage
            playnite-gemizite_10.90.1_all.deb
            playnite-gemizite-10.90.1-1.noarch.rpm
            playnite-gemizite-10.90.1-1-any.pkg.tar.zst
            CHANGELOG.md
          prerelease: false
        env:
          GITHUB_TOKEN: \${{ secrets.GITHUB_TOKEN }}`;
const FLATPAK_MANIFEST_YML = `app-id: link.playnite.PlayniteBazzite
runtime: org.freedesktop.Platform
runtime-version: '24.08'
sdk: org.freedesktop.Sdk
command: playnite-bazzite

finish-args:
  # Display, Audio & Hardware Acceleration (Wayland / X11 / Vulkan / Gamescope)
  - --socket=wayland
  - --socket=fallback-x11
  - --share=ipc
  - --device=dri
  - --socket=pulseaudio
  - --share=network
  - --device=all
  # Bazzite & SteamOS Game Library & Runner Filesystem Access
  - --filesystem=xdg-data/Steam:ro
  - --filesystem=~/.config/itch:ro
  - --filesystem=~/Games:rw
  - --filesystem=~/Emulation:rw
  - --filesystem=~/Applications:ro
  - --filesystem=~/.local/share/lutris:ro
  - --filesystem=~/.var/app/com.heroicgameslauncher.hgl:ro
  # Host Command Execution Bridge (launches umu-run, gamescope, mangohud, gamemoderun, waydroid)
  - --talk-name=org.freedesktop.Flatpak
  - --talk-name=org.freedesktop.portal.Desktop

modules:
  - name: playnite-bazzite
    buildsystem: simple
    build-commands:
      - install -dm755 /app/share/playnite-bazzite
      - cp -r dist/* /app/share/playnite-bazzite/
      - install -Dm755 flatpak/playnite-bazzite-launcher.sh /app/bin/playnite-bazzite
      - install -Dm644 flatpak/link.playnite.PlayniteBazzite.desktop /app/share/applications/link.playnite.PlayniteBazzite.desktop
      - install -Dm644 flatpak/link.playnite.PlayniteBazzite.metainfo.xml /app/share/metainfo/link.playnite.PlayniteBazzite.metainfo.xml
      - install -Dm644 public/assets/applogo.png /app/share/icons/hicolor/256x256/apps/link.playnite.PlayniteBazzite.png
    sources:
      - type: dir
        path: ..`;
const BUILD_PACKAGES_SCRIPT = `#!/usr/bin/env bash
# Builds .AppImage, .deb, .rpm, and .pkg.tar.zst GUI packages for all 23 supported Linux distros
set -euo pipefail
chmod +x packaging/build-packages.sh packaging/playnite-gemizite-launcher.sh
./packaging/build-packages.sh`;
const FlatpakInstallerModal = ({ onClose }) => {
  const [activeTab, setActiveTab] = reactExports.useState("DistroMatrix");
  const [copiedNote, setCopiedNote] = reactExports.useState(null);
  const handleCopy = (text, label) => {
    navigator.clipboard.writeText(text);
    setCopiedNote(`Copied ${label} to clipboard`);
    setTimeout(() => setCopiedNote(null), 3e3);
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full max-w-5xl border border-[#3e6184] bg-[#171e26] text-[#f2f2f2] shadow-2xl flex flex-col max-h-[88vh]", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-[#3355CDFF] bg-[#0D1225] px-5 py-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Package, { className: "h-5 w-5 text-[#55CDFF]" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-semibold text-sm tracking-wide", children: "Bazzite (Lead), SteamOS, Manjaro & 23-Distro Linux Packages (`.flatpak` · `.AppImage` · `.deb` · `.rpm` · `.pkg.tar.zst`)" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          onClick: onClose,
          className: "text-[#a3a3a3] hover:text-[#55CDFF] transition-colors p-1",
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "h-4 w-4" })
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap border-b border-[#2C3A67] bg-[#151e3d] px-5 pt-2 gap-1.5 text-xs", children: [
      { id: "DistroMatrix", label: "23-Distro GUI Package Matrix (Bazzite Lead)" },
      { id: "InstallGuide", label: "AppImage, SteamOS, Manjaro & GUI Install Guide" },
      { id: "GitHubWorkflow", label: ".github/workflows/build-flatpak.yml" },
      { id: "Manifest", label: "link.playnite.PlayniteBazzite.yml" }
    ].map((tab) => /* @__PURE__ */ jsxRuntimeExports.jsx(
      "button",
      {
        onClick: () => setActiveTab(tab.id),
        className: `px-3.5 py-1.5 border-t border-x transition-colors whitespace-nowrap shrink-0 ${activeTab === tab.id ? "border-[#55CDFF] bg-[#171e26] text-[#55CDFF] font-semibold" : "border-transparent text-[#a3a3a3] hover:text-white"}`,
        children: tab.label
      },
      tab.id
    )) }),
    copiedNote && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "bg-[#0D1225] border-b border-[#78ffa0]/50 px-5 py-2 text-xs text-[#78ffa0] flex items-center gap-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "h-4 w-4" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copiedNote })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 overflow-y-auto p-5 space-y-4 text-xs", children: [
      activeTab === "DistroMatrix" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#78ffa0]/60 bg-[#0D1225] p-4 space-y-1.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "font-semibold text-[#78ffa0] text-sm flex items-center gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Layers, { className: "h-4 w-4" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Automated GitHub Releases for Bazzite (Lead), SteamOS, Manjaro & 23 Linux Distributions" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[#a3a3a3] leading-relaxed", children: [
            "GitHub Actions automatically builds and attaches all 5 native GUI package formats to your repository's ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { className: "text-white", children: "GitHub Releases" }),
            " page:",
            " ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-[#55CDFF]", children: "playnite-bazzite.flatpak" }),
            ",",
            " ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-[#78ffa0]", children: "PlayniteGemiZite-10.90.1-x86_64.AppImage" }),
            ",",
            " ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-[#55CDFF]", children: "playnite-gemizite_10.90.1_all.deb" }),
            ",",
            " ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-[#fffca1]", children: "playnite-gemizite-10.90.1-1.noarch.rpm" }),
            ", and",
            " ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-white", children: "playnite-gemizite-10.90.1-1-any.pkg.tar.zst" }),
            "."
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "border border-[#2C3A67] bg-[#0a0e1e] overflow-x-auto", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("table", { className: "w-full text-left border-collapse text-xs", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("thead", { children: /* @__PURE__ */ jsxRuntimeExports.jsxs("tr", { className: "border-b border-[#2C3A67] bg-[#151e3d] text-[#55CDFF]", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "py-2 px-3 font-semibold", children: "Linux Distribution" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "py-2 px-3 font-semibold", children: "Primary Format" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "py-2 px-3 font-semibold", children: "Release File to Download" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "py-2 px-3 font-semibold", children: "Native Distro GUI Installer / Launcher" })
          ] }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("tbody", { className: "divide-y divide-[#2C3A67]/50", children: DISTRO_MATRIX.map((row) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "tr",
            {
              className: row.isLead ? "bg-[#2C3A67]/40 font-semibold text-white" : "hover:bg-[#151e3d]/60",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("td", { className: "py-2 px-3", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: row.isLead ? "text-[#78ffa0]" : "text-white", children: row.distro }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-[10px] text-[#a3a3a3] font-normal", children: row.family })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "py-2 px-3 font-mono text-[#55CDFF] whitespace-nowrap", children: row.packageFormat }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "py-2 px-3 font-mono text-[11px] text-[#78ffa0]", children: row.packageFile }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "py-2 px-3 text-[#f2f2f2]", children: row.guiInstaller })
              ]
            },
            row.distro
          )) })
        ] }) })
      ] }),
      activeTab === "InstallGuide" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#151e3d]/70 p-4 space-y-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-semibold text-white flex items-center gap-1.5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Terminal, { className: "h-4 w-4 text-[#55CDFF]" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Build All 5 Package Formats Locally (.flatpak, .AppImage, .deb, .rpm, .pkg.tar.zst)" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                onClick: () => handleCopy(
                  "chmod +x build-flatpak.sh packaging/build-packages.sh && ./build-flatpak.sh && ./packaging/build-packages.sh",
                  "multi-package build command"
                ),
                className: "flex items-center gap-1 text-[#55CDFF] hover:underline",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { className: "h-3.5 w-3.5" }),
                  " Copy Command"
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("pre", { className: "border border-[#2C3A67] bg-[#0a0e1e] p-3 font-mono text-[#78ffa0] overflow-x-auto", children: `chmod +x build-flatpak.sh packaging/build-packages.sh
./build-flatpak.sh
./packaging/build-packages.sh` })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#0D1225] p-4 space-y-2.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "font-semibold text-[#55CDFF] flex items-center gap-1.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldCheck, { className: "h-4 w-4 text-[#78ffa0]" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "SteamOS, Manjaro, AppImage & Multi-Distro GUI Compatibility Details" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-2 text-xs", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#151e3d]/50 p-2.5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-semibold text-white", children: "SteamOS (Steam Deck) & Bazzite" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[11px] text-[#a3a3a3] mt-1", children: "Both playnite-bazzite.flatpak (via KDE Discover) and PlayniteGemiZite-10.90.1-x86_64.AppImage survive immutable SteamOS steamos-readonly and Bazzite rpm-ostree updates and can be added to Steam Gaming Mode with one right-click." })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#151e3d]/50 p-2.5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-semibold text-white", children: "Manjaro & CachyOS (Pamac / Octopi)" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[11px] text-[#a3a3a3] mt-1", children: `Double-clicking playnite-gemizite-10.90.1-1-any.pkg.tar.zst opens directly inside Manjaro's Pamac ("Add/Remove Software") and CachyOS PackageInstaller with root:root tar ownership and clean .PKGINFO metadata.` })
            ] })
          ] })
        ] })
      ] }),
      activeTab === "GitHubWorkflow" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: ".github/workflows/build-flatpak.yml" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                onClick: () => handleCopy(GITHUB_ACTIONS_WORKFLOW_YML, "GitHub Actions workflow YAML"),
                className: "flex items-center gap-1 text-[#55CDFF] hover:underline",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { className: "h-3.5 w-3.5" }),
                  " Copy Workflow YAML"
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                onClick: () => triggerBrowserDownload(
                  "build-flatpak.yml",
                  GITHUB_ACTIONS_WORKFLOW_YML,
                  "text/yaml"
                ),
                className: "flex items-center gap-1 text-[#78ffa0] hover:underline",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { className: "h-3.5 w-3.5" }),
                  " Download build-flatpak.yml"
                ]
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("pre", { className: "border border-[#2C3A67] bg-[#0a0e1e] p-3.5 font-mono text-[11px] text-[#78ffa0] overflow-x-auto leading-relaxed", children: GITHUB_ACTIONS_WORKFLOW_YML })
      ] }),
      activeTab === "Manifest" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "flatpak/link.playnite.PlayniteBazzite.yml" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                onClick: () => handleCopy(FLATPAK_MANIFEST_YML, "Flatpak YAML manifest"),
                className: "flex items-center gap-1 text-[#55CDFF] hover:underline",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { className: "h-3.5 w-3.5" }),
                  " Copy YAML"
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                onClick: () => triggerBrowserDownload(
                  "link.playnite.PlayniteBazzite.yml",
                  FLATPAK_MANIFEST_YML,
                  "text/yaml"
                ),
                className: "flex items-center gap-1 text-[#78ffa0] hover:underline",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { className: "h-3.5 w-3.5" }),
                  " Download .yml"
                ]
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("pre", { className: "border border-[#2C3A67] bg-[#0a0e1e] p-3.5 font-mono text-[11px] text-[#78ffa0] overflow-x-auto leading-relaxed", children: FLATPAK_MANIFEST_YML })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-t border-[#2C3A67] bg-[#0D1225] px-5 py-2.5 text-xs", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#a3a3a3]", children: [
        "Outputs: ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-[#55CDFF]", children: ".flatpak" }),
        " ·",
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-[#78ffa0]", children: ".AppImage" }),
        " ·",
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-[#55CDFF]", children: ".deb" }),
        " ·",
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-[#fffca1]", children: ".rpm" }),
        " ·",
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-white", children: ".pkg.tar.zst" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            onClick: () => triggerBrowserDownload(
              "build-flatpak.yml",
              GITHUB_ACTIONS_WORKFLOW_YML,
              "text/yaml"
            ),
            className: "flex items-center gap-1.5 border border-[#78ffa0] bg-[#151e3d] px-3.5 py-1 font-semibold text-[#78ffa0] hover:bg-[#2C3A67]",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(GitBranch, { className: "h-3.5 w-3.5" }),
              " Download GitHub Workflow (.yml)"
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            onClick: () => triggerBrowserDownload(
              "build-packages.sh",
              BUILD_PACKAGES_SCRIPT,
              "text/x-shellscript"
            ),
            className: "flex items-center gap-1.5 border border-[#55CDFF] bg-[#2C3A67] px-3.5 py-1 font-semibold text-white hover:bg-[#247BA0]",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(FileCode, { className: "h-3.5 w-3.5" }),
              " Download Package Builder"
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            onClick: onClose,
            className: "border border-[#3e6184] bg-[#0a0e1e] px-4 py-1 hover:bg-[#2C3A67]",
            children: "Close"
          }
        )
      ] })
    ] })
  ] }) });
};

export { FlatpakInstallerModal };
export default FlatpakInstallerModal;
