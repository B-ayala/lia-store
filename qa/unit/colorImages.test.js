const test = require('node:test');
const assert = require('node:assert/strict');
const { createProductSchema } = require('../../schemas/productSchema');

const baseProduct = { name: 'Remera', price: 100 };
const parseVariants = (variants) => createProductSchema.safeParse({ ...baseProduct, variants });
const photo = (name) => `https://res.cloudinary.com/demo/image/upload/v1/${name}.jpg`;
const colorVariant = (imagesByOption, options = ['Rojo', 'Nombre|#C8A58B']) => ({ name: 'Color', options, imagesByOption });
const rejects = (imagesByOption, options) => assert.equal(parseVariants([colorVariant(imagesByOption, options)]).success, false);

test.beforeEach(() => { delete process.env.CLOUDINARY_CLOUD_NAME; });

test('imagesByOption válido se conserva junto al resto de la variante', () => {
  const variant = { ...colorVariant({ Rojo: [photo('a')], 'Nombre|#C8A58B': [photo('b'), photo('c')] }), extra: 1 };
  const result = parseVariants([variant]);
  assert.equal(result.success, true);
  assert.deepEqual(result.data.variants[0], variant);
});

test('imagesByOption se rechaza en una variante que no es Color', () => {
  const talle = { name: 'Talle', options: ['M'], imagesByOption: { M: [photo('a')] } };
  assert.equal(parseVariants([talle]).success, false);
});

test('el nombre Color se reconoce sin importar mayúsculas ni espacios', () => {
  const variant = { ...colorVariant({ Rojo: [photo('a')] }), name: '  COLOR ' };
  assert.equal(parseVariants([variant]).success, true);
});

test('claves peligrosas (JSON.parse crea la propia) se rechazan', () => {
  for (const key of ['__proto__', 'constructor', 'prototype']) {
    const imagesByOption = JSON.parse(`{"${key}": ["${photo('a')}"]}`);
    rejects(imagesByOption, [key]);
  }
});

test('la clave debe existir en options de esa variante (trim, case-sensitive) y no ser vacía', () => {
  rejects({ Verde: [photo('a')] });
  rejects({ rojo: [photo('a')] });
  rejects({ '': [photo('a')] }, ['']);
  rejects({ ['x'.repeat(101)]: [photo('a')] }, ['x'.repeat(101)]);
  assert.equal(parseVariants([colorVariant({ ' Rojo ': [photo('a')] })]).success, true);
  assert.equal(parseVariants([colorVariant({ Rojo: [photo('a')] }, [' Rojo '])]).success, true);
});

test('el valor debe ser un array de strings y imagesByOption un objeto plano', () => {
  rejects({ Rojo: photo('a') });
  rejects({ Rojo: [5] });
  rejects({ Rojo: [null] });
  rejects({ Rojo: null });
  rejects([photo('a')]);
  rejects(null);
  rejects('texto');
});

test('URLs con javascript:, data:, http:, otro host, credenciales o puerto se rechazan', () => {
  const bad = [
    'javascript:alert(1)',
    'data:image/png;base64,AAAA',
    'http://res.cloudinary.com/demo/image/upload/a.jpg',
    'https://evil.com/a.jpg',
    'https://res.cloudinary.com.evil.com/a.jpg',
    'https://user@res.cloudinary.com/demo/a.jpg',
    'https://res.cloudinary.com:8443/demo/a.jpg',
    'no-es-url',
    '   ',
  ];
  for (const url of bad) rejects({ Rojo: [url] });
});

test('URL de más de 2000 caracteres se rechaza y de exactamente 2000 se acepta', () => {
  const prefix = 'https://res.cloudinary.com/demo/';
  const exact = prefix + 'a'.repeat(2000 - prefix.length);
  assert.equal(exact.length, 2000);
  assert.equal(parseVariants([colorVariant({ Rojo: [exact] })]).success, true);
  rejects({ Rojo: [`${exact}a`] });
});

test('con CLOUDINARY_CLOUD_NAME exige el prefijo de la cuenta en el path', () => {
  process.env.CLOUDINARY_CLOUD_NAME = 'mi-cuenta';
  rejects({ Rojo: [photo('a')] });
  const own = 'https://res.cloudinary.com/mi-cuenta/image/upload/a.jpg';
  assert.equal(parseVariants([colorVariant({ Rojo: [own] })]).success, true);
  rejects({ Rojo: ['https://res.cloudinary.com/mi-cuentax/image/upload/a.jpg'] });
});

test('máximo 10 fotos por color (11 se rechaza) y 100 claves (101 se rechaza)', () => {
  const ten = Array.from({ length: 10 }, (_, i) => photo(`f${i}`));
  assert.equal(parseVariants([colorVariant({ Rojo: ten })]).success, true);
  rejects({ Rojo: [...ten, photo('f10')] });

  const options = Array.from({ length: 101 }, (_, i) => `C${i}`);
  const toMap = (list) => Object.fromEntries(list.map((option) => [option, [photo('a')]]));
  assert.equal(parseVariants([colorVariant(toMap(options.slice(0, 100)), options.slice(0, 100))]).success, true);
  rejects(toMap(options), options);
});

test('normaliza: deduplica, recorta URLs, descarta colores vacíos y elimina el campo si queda vacío', () => {
  const result = parseVariants([colorVariant({ Rojo: [photo('a'), ` ${photo('a')} `, photo('b')], 'Nombre|#C8A58B': [] })]);
  assert.equal(result.success, true);
  assert.deepEqual(result.data.variants[0].imagesByOption, { Rojo: [photo('a'), photo('b')] });

  const empty = parseVariants([colorVariant({ Rojo: [] })]);
  assert.equal(empty.success, true);
  assert.equal('imagesByOption' in empty.data.variants[0], false);
  assert.deepEqual(empty.data.variants[0].options, ['Rojo', 'Nombre|#C8A58B']);
});

test('normaliza: las claves recortadas que colisionan se fusionan sin repetir fotos', () => {
  const result = parseVariants([colorVariant({ Rojo: [photo('a')], ' Rojo': [photo('a'), photo('b')] })]);
  assert.equal(result.success, true);
  assert.deepEqual(result.data.variants[0].imagesByOption, { Rojo: [photo('a'), photo('b')] });
});
