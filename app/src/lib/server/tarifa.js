// CalculadoraTarifa – regra de negócio central do GUSTEC (RN04 e RN05).
// Vale para o cliente avulso; a isenção do mensalista (RN09) é decidida no ServicoEstadia.
// Mesmos nomes do diagrama de classes e do diagrama de sequência do UC06.

const MINUTOS_POR_HORA = 60;
const HORAS_POR_DIA = 24;

export class CalculadoraTarifa {
  /**
   * Valor devido por uma estadia.
   * @param {Date} entrada
   * @param {Date} saida
   * @param {{valor_primeira_hora:number, valor_hora_adicional:number, valor_diaria:number, tolerancia_min:number}} tarifa
   * @returns {number} valor em reais, com duas casas
   */
  calcular(entrada, saida, tarifa) {
    const minutos = this.minutosDePermanencia(entrada, saida);
    const horas = this.horasCobraveis(minutos, tarifa.tolerancia_min);
    if (horas === 0) return 0; // RN04: isenção por tolerância

    // RN05: cada período completo de 24 h vale uma diária
    const dias = Math.floor(horas / HORAS_POR_DIA);
    const horasRestantes = horas % HORAS_POR_DIA;

    let valor = dias * tarifa.valor_diaria;
    if (horasRestantes > 0) {
      const parcial = tarifa.valor_primeira_hora + (horasRestantes - 1) * tarifa.valor_hora_adicional;
      valor += this.aplicarTetoDiaria(parcial, tarifa);
    }
    return Math.round(valor * 100) / 100;
  }

  /** Minutos entre entrada e saída; minuto iniciado conta como inteiro. */
  minutosDePermanencia(entrada, saida) {
    return Math.max(0, Math.ceil((saida.getTime() - entrada.getTime()) / 60000));
  }

  /**
   * RN04: dentro da tolerância não há hora cobrável.
   * RN05: depois dela, cada hora iniciada é cobrada integralmente.
   */
  horasCobraveis(minutos, toleranciaMin) {
    if (minutos <= toleranciaMin) return 0;
    return Math.ceil(minutos / MINUTOS_POR_HORA);
  }

  /** RN05: o valor de um período de até 24 h não ultrapassa a diária. */
  aplicarTetoDiaria(valor, tarifa) {
    return Math.min(valor, tarifa.valor_diaria);
  }
}
