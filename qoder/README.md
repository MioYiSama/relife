# Qoder

## Setup

1. Download `qoderclicn` from <https://static.qoder.com.cn/qoder-cli-cn/channels/manifest.json> to `./qoder/qoderclicn`.
2. Run `./qoder/qoderclicn login`

## Usage

```text
$ ./qoder/qoderclicn sites --help
Build, publish and manage Qoder Sites.

Usage:
  sites list                     List your sites (add --input '{"scope":"shared"}' for sites shared with you)
  sites operations               List the available operations catalog
  sites describe <operation>     Show one operation's input JSON Schema
  sites <operation> [--input <JSON> | --input-file <path>]
                                 Run one operation; uses the local Qoder login
  sites --session <id> ...       Session-scoped invocation used by in-session Skills

Pipe any command to get single-line JSON.
```
