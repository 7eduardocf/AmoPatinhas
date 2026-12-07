jest.mock('../../src/config/env', () => ({ usarBlob: true, naVercel: true, pastaUploads: '/tmp/amopatinhas-teste' }));
jest.mock('@vercel/blob', () => ({ put: jest.fn(), del: jest.fn() }));

const blob = require('@vercel/blob');
const { uploadDeImagem, enderecoPublico, caminhoDoUpload, apagarUpload } = require('../../src/middlewares/upload');

describe('upload com o Vercel Blob', () => {
  beforeEach(() => jest.clearAllMocks());

  test('manda a imagem para o Blob e guarda o endereço completo', async () => {
    blob.put.mockResolvedValue({ url: 'https://loja.public.blob.vercel-storage.com/animais/foto-abc.jpg' });
    const [, enviar] = uploadDeImagem('animais');
    const req = { file: { mimetype: 'image/jpeg', buffer: Buffer.from('imagem') } };
    const proximo = jest.fn();

    await enviar(req, {}, proximo);

    expect(blob.put).toHaveBeenCalledWith(
      expect.stringMatching(/^animais\/[0-9a-f-]{36}\.jpg$/),
      expect.any(Buffer),
      { access: 'public', contentType: 'image/jpeg', addRandomSuffix: true },
    );
    expect(req.file.filename).toBe('https://loja.public.blob.vercel-storage.com/animais/foto-abc.jpg');
    expect(req.file.buffer).toBeUndefined();
    expect(proximo).toHaveBeenCalledWith();
    expect(enderecoPublico('animais', req.file)).toBe(req.file.url);
  });

  test('sem imagem na requisição, segue sem chamar o Blob', async () => {
    const [, enviar] = uploadDeImagem('denuncias');
    const proximo = jest.fn();
    await enviar({}, {}, proximo);
    expect(blob.put).not.toHaveBeenCalled();
    expect(proximo).toHaveBeenCalledWith();
  });

  test('se o Blob falhar, responde 503 com uma mensagem clara', async () => {
    blob.put.mockRejectedValue(new Error('fora do ar'));
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const [, enviar] = uploadDeImagem('animais');
    const proximo = jest.fn();
    await enviar({ file: { mimetype: 'image/png', buffer: Buffer.from('x') } }, {}, proximo);
    expect(proximo).toHaveBeenCalledWith(expect.objectContaining({ status: 503 }));
  });

  test('apaga do Blob os endereços completos e deixa os caminhos antigos para o disco', () => {
    blob.del.mockResolvedValue();
    apagarUpload('animais', 'https://loja.public.blob.vercel-storage.com/animais/foto-abc.jpg');
    expect(blob.del).toHaveBeenCalledWith('https://loja.public.blob.vercel-storage.com/animais/foto-abc.jpg');

    blob.del.mockClear();
    apagarUpload('animais', '/uploads/animais/antiga.jpg');
    expect(blob.del).not.toHaveBeenCalled();
  });

  test('o caminho de um anexo no Blob é o próprio endereço', () => {
    const endereco = 'https://loja.public.blob.vercel-storage.com/denuncias/anexo.webp';
    expect(caminhoDoUpload('denuncias', endereco)).toBe(endereco);
    expect(caminhoDoUpload('denuncias', 'anexo.webp')).toBe('/tmp/amopatinhas-teste/denuncias/anexo.webp');
  });
});

test('sem Blob, o endereço público continua sendo a pasta /uploads', () => {
  expect(enderecoPublico('animais', { filename: 'foto.webp' })).toBe('/uploads/animais/foto.webp');
});
