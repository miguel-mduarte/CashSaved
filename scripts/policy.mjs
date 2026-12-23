const privatePath =
  /(^|\/)(?:\.env(?!\.example$)(?:\..*)?|public\/pdf\.worker\.min\.mjs|CLAUDE\.local\.md|.*\.(?:ofx|qfx|qif|pdf|pem|key|p12|dump|bak|csv|xlsx|log)|(?:node_modules|exemplos-extratos|\.next|dist|test-results|playwright-report|\.vercel|\.supabase)\/.*)$/i;
const credentials = [
  /\beyJ[\w-]{12,}\.[\w-]{12,}\.[\w-]{12,}/,
  /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----/,
  /\bsb_secret_[\w-]{16,}/,
  /\b(?:gh[pousr]_|github_pat_)[\w]{30,}/,
  /\bpostgres(?:ql)?:\/\/[^\s:/]+:[^\s/@]+@/i,
];

export function inspectFile(file, content) {
  if (privatePath.test(file))
    return [`${file} · arquivo privado ou gerado no Git`];
  if (credentials.some((pattern) => pattern.test(content))) {
    return [
      `${file} · possível credencial, verificar em privado conforme docs/agentes/seguranca.md`,
    ];
  }
  return [];
}

export function inspectChange(status, file, lastMigration) {
  if (!/^database\/migrations\//i.test(file)) return [];
  if (status !== "A")
    return [
      file + " · preserve o histórico SQL e crie uma migração incremental",
    ];

  const match =
    /^database\/migrations\/(\d{4})(\d{2})(\d{2})_[a-z0-9_]+\.sql$/.exec(file);
  if (!match) return [file + " · use AAAAMMDD_nome.sql na pasta de migrações"];
  const [, year, month, day] = match;
  const iso = `${year}-${month}-${day}`;
  const date = new Date(iso);
  if (
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== iso
  )
    return [file + " · data de migração inválida"];
  return lastMigration && file <= lastMigration
    ? [file + " · use um nome posterior a " + lastMigration]
    : [];
}

export function checkSuite(
  { passed, failed, skipped, todo, cancelled = 0 },
  minimum,
) {
  return !Number.isInteger(passed) ||
    failed !== 0 ||
    skipped !== 0 ||
    todo !== 0 ||
    cancelled !== 0 ||
    passed < minimum
    ? [
        `Mínimo ${minimum}, passaram ${passed}, falharam ${failed}, pulados ${skipped}, pendentes ${todo}, cancelados ${cancelled}`,
      ]
    : [];
}
