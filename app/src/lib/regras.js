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
