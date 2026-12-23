const privatePath =
  /(^|\/)(?:\.env(?!\.example$)(?:\..*)?|public\/pdf\.worker\.min\.mjs|CLAUDE\.local\.md|.*\.(?:ofx|qfx|qif|pdf|pem|key|p12|dump|bak|csv|xlsx|log)|(?:node_modules|exemplos-extratos|\.next|dist|test-results|playwright-report|\.vercel|\.supabase)\/.*)$/i;
const credentials = [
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

export function inspectChange(status, file) {
  return status !== "A" && /^database\/migrations\/.+\.sql$/i.test(file)
    ? [`${file} · preserve o histórico SQL e crie uma migração incremental`]
    : [];
}

export function checkSuite({ passed, failed, skipped, todo }, minimum) {
  return failed || skipped || todo || passed < minimum
    ? [
        `Mínimo ${minimum}, passaram ${passed}, falharam ${failed}, pulados ${skipped}, pendentes ${todo}`,
      ]
    : [];
}
