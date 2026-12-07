/**
 * Tira a palavra "Exemplo" dos nomes das ONGs, clínicas e contas de demonstração
 * em bancos que já tinham os dados do seed antigo. Assim dá para atualizar sem
 * rodar o seed de novo (o seed apaga tudo). Só muda os registros com os nomes
 * antigos exatos: nada que alguém tenha cadastrado é alterado.
 */

const INSTITUICOES = [
  ['Abrigo Exemplo Rio Negro', 'Abrigo Rio Negro'],
  ['ONG Exemplo Patas do Tarumã', 'ONG Patas do Tarumã'],
  ['Coletivo Exemplo Zona Leste', 'Coletivo Amigos da Zona Leste'],
  ['Lar Temporário Exemplo Flores', 'Lar Temporário Flores'],
  ['Clínica Veterinária Exemplo Adrianópolis', 'Clínica Veterinária Adrianópolis'],
  ['Hospital Veterinário Exemplo Cidade Nova', 'Hospital Veterinário Cidade Nova'],
  ['Consultório Veterinário Exemplo Parque 10', 'Consultório Veterinário Parque 10'],
  ['ONG Exemplo Ponta Negra', 'ONG Ponta Negra'],
];

const USUARIOS = [
  ['ong@example.org', 'Equipe do Abrigo Exemplo', 'Equipe do Abrigo Rio Negro'],
  ['clinica@example.org', 'Clínica Exemplo Adrianópolis', 'Equipe da Clínica Adrianópolis'],
  ['ong.nova@example.org', 'ONG Nova Exemplo', 'Equipe da ONG Ponta Negra'],
];

// Endereços inventados do seed antigo. O mapa usa a latitude e a longitude, não o endereço.
const ENDERECOS_ANTIGOS = ['Rua Exemplo, 100', 'Avenida Exemplo, 2000', 'Travessa Exemplo, 10'];

const LOCAIS_DENUNCIAS = [
  ['Avenida Exemplo, perto da parada', 'Parada de ônibus perto do terminal'],
  ['Rua Exemplo, casa de muro azul', 'Casa de muro azul, perto da escola do bairro'],
  ['Galpão na Rua Exemplo', 'Galpão abandonado perto do igarapé'],
];

exports.up = async function (knex) {
  for (const [antigo, novo] of INSTITUICOES) {
    await knex('instituicoes').where({ nome: antigo }).update({ nome: novo });
  }
  for (const [email, antigo, novo] of USUARIOS) {
    await knex('usuarios').where({ email, nome: antigo }).update({ nome: novo });
  }
  await knex('instituicoes').whereIn('endereco', ENDERECOS_ANTIGOS).update({ endereco: null });
  for (const [antigo, novo] of LOCAIS_DENUNCIAS) {
    await knex('denuncias').where({ local_referencia: antigo }).update({ local_referencia: novo });
  }
  await knex('denuncias').where({ contato_retorno: 'vizinho.exemplo@example.org' }).update({ contato_retorno: 'vizinho@example.org' });
  await knex('avisos').where({ contato: 'leitor.exemplo@example.org' }).update({ contato: 'leitor@example.org' });
};

// Volta só os nomes. Os endereços inventados não fazem falta e não são recriados.
exports.down = async function (knex) {
  for (const [antigo, novo] of INSTITUICOES) {
    await knex('instituicoes').where({ nome: novo }).update({ nome: antigo });
  }
  for (const [email, antigo, novo] of USUARIOS) {
    await knex('usuarios').where({ email, nome: novo }).update({ nome: antigo });
  }
};
