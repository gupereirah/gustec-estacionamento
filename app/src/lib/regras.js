// Regras puras, usadas no servidor (validação) e na tela de entrada (filtro das vagas).

/** RN03: tipos de vaga que um veículo pode ocupar. */
export function tiposDeVagaCompativeis(veiculo) {
  if (veiculo.tipo === 'moto') return ['moto'];
  return veiculo.pcd ? ['pcd', 'carro'] : ['carro'];
}

/** RN03: a vaga serve para o veículo? */
export function compativelCom(veiculo, vaga) {
  return tiposDeVagaCompativeis(veiculo).includes(vaga.tipo);
}

/** RN09: veículo vinculado a um cliente é de mensalista; sem cliente, é avulso. */
export function ehMensalista(veiculo) {
  return veiculo.cliente_id !== null && veiculo.cliente_id !== undefined;
}

/** Perfis de acesso (atores): Operador ⊂ Supervisor ⊂ Gerente. */
export const PERFIS = ['operador', 'supervisor', 'gerente'];

/** RN10: maior desconto (%) que cada perfil pode conceder na saída. */
export const LIMITE_DESCONTO = { operador: 20, supervisor: 50, gerente: 100 };

/** RN10: opções de desconto oferecidas na tela, até o limite do perfil. */
export function opcoesDeDesconto(perfil) {
  return [0, 10, 20, 50, 100].filter((p) => p <= (LIMITE_DESCONTO[perfil] ?? 0));
}

/** RN10: valor final depois do desconto, com duas casas. */
export function aplicarDesconto(valor, percentual) {
  return Math.round(valor * (100 - percentual)) / 100;
}
