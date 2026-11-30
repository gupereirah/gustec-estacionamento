// ServicoOcorrencia – UC10 (Abrir Ocorrência, do operador) e UC11 (Tratar Ocorrência,
// do supervisor). Mesmos nomes do diagrama de classes.

import { repositorios } from './db.js';
import { ErroNegocio } from './estadia.js';
import { normalizarPlaca, validarPlaca } from './validacao.js';
import { TIPO_OCORRENCIA, paraSql } from '../formato.js';

export class ServicoOcorrencia {
  /**
   * @param {D1Database} db
   * @param {() => Date} relogio injetável nos testes
   */
  constructor(db, relogio = () => new Date()) {
    const r = repositorios(db);
    this.ocorrencias = r.ocorrencias;
    this.estadias = r.estadias;
    this.relogio = relogio;
  }

  /**
   * UC10 – Abrir Ocorrência. A placa é opcional (o problema pode ser do pátio);
   * se o veículo estiver estacionado, a ocorrência fica ligada à estadia aberta.
   */
  async abrir({ tipo, placa = '', descricao = '' }) {
    if (!(tipo in TIPO_OCORRENCIA)) throw new ErroNegocio('Escolha o tipo da ocorrência.', 'TIPO');

    let placaOk = null;
    if (String(placa).trim()) {
      placaOk = normalizarPlaca(placa);
      if (!validarPlaca(placaOk)) throw new ErroNegocio('Placa inválida: use AAA0A00 ou AAA0000 (RN06).', 'PLACA');
    }
    const texto = String(descricao).trim().slice(0, 300) || null;
    if (tipo === 'outro' && !texto) throw new ErroNegocio('Descreva a ocorrência.', 'DESCRICAO');

    const estadia = placaOk ? await this.estadias.buscarAberta(placaOk) : null;
    return this.ocorrencias.salvar({
      estadia_id: estadia?.id ?? null,
      placa: placaOk,
      tipo,
      descricao: texto,
      aberta_em: paraSql(this.relogio())
    });
  }

  /** UC11 – Tratar Ocorrência (RN11): exige o texto da resolução. */
  async resolver(id, resolucao) {
    const texto = String(resolucao ?? '').trim();
    if (texto.length < 5) throw new ErroNegocio('Informe como a ocorrência foi resolvida (mínimo de 5 caracteres).', 'RESOLUCAO');
    const ok = await this.ocorrencias.resolver(id, texto, paraSql(this.relogio()));
    if (!ok) throw new ErroNegocio('Somente ocorrências abertas podem ser resolvidas (RN11).', 'RN11');
  }
}
