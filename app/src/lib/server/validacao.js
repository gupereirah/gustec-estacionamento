// Validações de entrada feitas sempre no servidor (RNF03) – RN06.

/** Remove separadores e coloca em maiúsculas: 'abc-1d23' → 'ABC1D23' */
export function normalizarPlaca(placa) {
  return String(placa ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** RN06: padrão Mercosul (AAA0A00) ou padrão anterior (AAA0000) */
export function validarPlaca(placa) {
  return /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(placa);
}

export function somenteDigitos(valor) {
  return String(valor ?? '').replace(/\D/g, '');
}

/** RN06: CPF com 11 dígitos e dígitos verificadores corretos */
export function validarCpf(cpf) {
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
  const digito = (tamanho) => {
    let soma = 0;
    for (let i = 0; i < tamanho; i++) soma += Number(cpf[i]) * (tamanho + 1 - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return digito(9) === Number(cpf[9]) && digito(10) === Number(cpf[10]);
}

/** Lê um campo de texto do formulário já sem espaços nas pontas */
export function texto(form, campo) {
  return String(form.get(campo) ?? '').trim();
}

/** Lê um número aceitando vírgula decimal ('12,50'); devolve NaN se inválido */
export function numero(form, campo) {
  const bruto = texto(form, campo).replace(/\./g, (m, i, s) => (s.includes(',') ? '' : m)).replace(',', '.');
  return bruto === '' ? NaN : Number(bruto);
}

/**
 * RN12: número do prisma, opcional. Vazio → null; inteiro de 1 a 9999 → número;
 * qualquer outra coisa → NaN (o serviço recusa).
 */
export function normalizarPrisma(valor) {
  const bruto = String(valor ?? '').trim();
  if (bruto === '') return null;
  if (!/^\d{1,4}$/.test(bruto) || Number(bruto) === 0) return NaN;
  return Number(bruto);
}

/** Marca e modelo, opcional: texto livre de até 60 caracteres; vazio → null. */
export function normalizarModelo(valor) {
  const limpo = String(valor ?? '').replace(/\s+/g, ' ').trim().slice(0, 60);
  return limpo === '' ? null : limpo;
}
