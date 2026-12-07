import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Termos de uso e política de privacidade (LGPD, Lei 13.709/2018). */
@Component({
  selector: 'app-privacidade',
  imports: [RouterLink],
  template: `
    <article class="conteiner pagina">
      <h1>Termos de uso e privacidade</h1>
      <p class="lide">
        O AmoPatinhas é um projeto acadêmico de TCC. Esta página explica quais dados pessoais o sistema
        usa, para quê e quem pode vê-los, conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018).
      </p>

      <h2>Quais dados guardamos</h2>
      <ul>
        <li><strong>Conta:</strong> nome, e-mail, telefone (opcional), CPF (opcional) e a senha, guardada só como código criptografado (hash), nunca como texto.</li>
        <li><strong>Animais:</strong> dados do animal, bairro de referência e histórico de saúde. Nunca o endereço do tutor.</li>
        <li><strong>Pedidos de adoção:</strong> a mensagem que você escreve para a ONG.</li>
        <li><strong>Denúncias:</strong> o que foi relatado, o local da ocorrência, a foto (se enviada) e, se você quiser, um contato.</li>
        <li><strong>Avisos de animal encontrado:</strong> onde o animal foi visto e, se você quiser, um contato.</li>
      </ul>

      <h2>Para que usamos</h2>
      <ul>
        <li>Identificar os animais e manter o histórico de saúde e de responsáveis.</li>
        <li>Permitir que a ONG fale com quem pediu uma adoção.</li>
        <li>Analisar denúncias e, quando for o caso, encaminhá-las aos órgãos responsáveis.</li>
        <li>Gerar indicadores sem identificar pessoas (totais por bairro, por situação, por período).</li>
      </ul>

      <h2>Quem vê o quê</h2>
      <ul>
        <li>O público vê os dados dos animais e das instituições aprovadas. Dados pessoais de tutores não aparecem para o público.</li>
        <li>Na ficha do animal, o nome, o e-mail e o telefone do tutor aparecem só para o próprio tutor e para a administração.</li>
        <li>O número completo do microchip não é exibido; a busca por microchip exige o número inteiro.</li>
        <li>Ao pedir uma adoção, o seu nome, e-mail e telefone ficam visíveis para a ONG responsável pelo animal.</li>
        <li>Denúncias e seus anexos só são vistos pela administração. Quem denunciou acompanha apenas o status, pelo protocolo.</li>
        <li>Na denúncia sem identificação, o sistema não grava a sua conta nem um contato.</li>
      </ul>

      <h2>Segurança</h2>
      <p>
        A sessão fica num cookie protegido, que o JavaScript da página não consegue ler. Todas as permissões
        são conferidas no servidor, e o login tem limite de tentativas.
      </p>

      <h2>Seus direitos</h2>
      <p>
        Você pode pedir para ver, corrigir ou excluir os seus dados, ou desativar a sua conta, falando com a
        administração do AmoPatinhas. Os dados de animais e de saúde podem ser mantidos sem identificar
        pessoas, porque fazem parte do histórico do animal.
      </p>

      <h2>Uso do sistema</h2>
      <p>
        Ao criar uma conta, você se compromete a informar dados verdadeiros e a não usar o sistema para
        fazer denúncias falsas. Contas que descumprirem estas regras podem ser desativadas.
      </p>

      <p class="voltar"><a routerLink="/cadastrar">Voltar para o cadastro</a></p>
    </article>
  `,
  styles: `
    .pagina {
      padding-block: clamp(2rem, 5vw, 3.5rem) clamp(3rem, 7vw, 5rem);
      max-width: 50rem;
    }
    .lide {
      font-size: 1.12rem;
      color: var(--pedra);
    }
    h2 {
      font-size: 1.35rem;
      margin-top: 2rem;
    }
    li {
      margin-bottom: 0.4rem;
    }
    .voltar {
      margin-top: 2rem;
    }
  `,
})
export class Privacidade {}
