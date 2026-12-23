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
  if (
    status === "A" &&
    lastMigration &&
    /^database\/migrations\//i.test(file) &&
    /\.sql$/i.test(file) &&
    (!/^database\/migrations\/\d{8}_[a-z0-9_]+\.sql$/.test(file) ||
      file <= lastMigration)
  ) {
    return [file + " · use AAAAMMDD_nome.sql após " + lastMigration];
  }
  return status !== "A" && /^database\/migrations\/.+\.sql$/i.test(file)
    ? [`${file} · preserve o histórico SQL e crie uma migração incremental`]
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
