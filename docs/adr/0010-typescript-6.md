# ADR-0010: Pin TypeScript 6.0

Status: Accepted (2026-12-17)

## Context
TypeScript 7.x (native Go compiler) is npm `latest`. Its package no longer exports the classic JavaScript
compiler API (`typescript` main export is only a version stub), which Next.js build-time type checking and
other tooling rely on.

## Decision
Pin `typescript@~6.0.3` across the workspace. Re-evaluate when Next.js documents TypeScript 7 support.
