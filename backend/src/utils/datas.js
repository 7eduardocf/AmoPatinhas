/** Data de hoje (AAAA-MM-DD) no fuso de Manaus, para não virar o dia às 20h. */
function hojeEmManaus() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Manaus' }).format(new Date());
}

function somarDias(data, dias) {
  const base = new Date(`${data}T12:00:00Z`);
  base.setUTCDate(base.getUTCDate() + dias);
  return base.toISOString().slice(0, 10);
}

module.exports = { hojeEmManaus, somarDias };
