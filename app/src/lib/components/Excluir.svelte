<script>
  // Botão de exclusão com confirmação em janela modal (Delete do CRUD).
  import { enhance } from '$app/forms';
  import Icone from './Icone.svelte';

  let { id, titulo, texto = 'Esta ação não pode ser desfeita.' } = $props();
  let janela = $state();
</script>

<button type="button" class="botao fantasma pequeno icone perigo-texto" title="Excluir" aria-label="Excluir" onclick={() => janela.showModal()}>
  <Icone nome="lixeira" tamanho={17} />
</button>

<dialog class="modal" bind:this={janela}>
  <form
    method="POST"
    action="?/excluir"
    use:enhance={() =>
      async ({ update }) => {
        janela.close();
        await update();
      }}
  >
    <input type="hidden" name="id" value={id} />
    <div class="modal-corpo">
      <span class="bolha vermelho" style="width:44px;height:44px;border-radius:12px;display:grid;place-items:center;flex-shrink:0">
        <Icone nome="lixeira" />
      </span>
      <div>
        <h3>{titulo}</h3>
        <p class="suave" style="white-space: normal">{texto}</p>
      </div>
    </div>
    <div class="modal-acoes">
      <button type="button" class="botao secundario" onclick={() => janela.close()}>Voltar</button>
      <button class="botao perigo">Excluir</button>
    </div>
  </form>
</dialog>
