#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Writes helia_sample.json, a griffe 1.7.3 dump of a small package, for the
 * Svelte gallery's sample Python reference and the renderer tests that
 * compile every page. Hand-written in the shape the extractor pins, like the
 * dumps in pyref-extract.test.mjs, so it needs no Python to regenerate:
 *
 *   node tests/fixtures/griffe/build.mjs > tests/fixtures/griffe/helia_sample.json
 *
 * The prose carries the things a renderer has to escape -- a `<root>`
 * placeholder and `{cwd}` braces -- and the class carries an admonition.
 */

const name = (n) => ({ cls: 'ExprName', name: n });
let line = 0;
const at = () => ({ lineno: (line += 10) });
const file = (p) => `/build/src/${p.split('.').join('/')}.py`;
const p = (n, ann, def = null) => ({
  name: n,
  kind: 'positional or keyword',
  annotation: ann,
  default: def,
});
const fn = (
  path,
  {
    parameters = [],
    returns = null,
    parsed = [],
    module = path.split('.').slice(0, -1).join('.'),
  } = {},
) => ({
  ...at(),
  kind: 'function',
  name: path.split('.').pop(),
  path,
  filepath: file(module),
  members: {},
  labels: [],
  parameters,
  returns,
  docstring: { parsed },
});
const cls = (path, { parsed = [], members = {} } = {}) => ({
  ...at(),
  kind: 'class',
  name: path.split('.').pop(),
  path,
  filepath: file(path.split('.').slice(0, -1).join('.')),
  members,
  labels: [],
  bases: [],
  decorators: [],
  docstring: { parsed },
});
const mod = (path, members, parsed = []) => ({
  ...at(),
  kind: 'module',
  name: path.split('.').pop(),
  path,
  filepath: file(path),
  members,
  labels: [],
  docstring: { parsed },
});
const dump = {
  helia_sample: mod(
    'helia_sample',
    {
      load: fn('helia_sample.load', {
        parameters: [p('path', name('str')), p('retries', name('int'), '3')],
        returns: name('Model'),
        parsed: [
          {
            kind: 'text',
            value:
              'Load a model from disk.\n\nThe file is read once and validated against the [Model][helia_sample.Model] schema before anything is returned. A path may start with a <root> placeholder, resolved against {cwd}.',
          },
          {
            kind: 'parameters',
            value: [
              {
                name: 'path',
                annotation: name('str'),
                description: 'Where the model file is.',
                value: null,
              },
              {
                name: 'retries',
                annotation: name('int'),
                description: 'How many times to retry a busy file.',
                value: '3',
              },
            ],
          },
          {
            kind: 'returns',
            value: [
              {
                name: '',
                annotation: name('Model'),
                description: 'The loaded model.',
              },
            ],
          },
          {
            kind: 'raises',
            value: [
              {
                annotation: name('FileNotFoundError'),
                description: 'No file at `path`.',
              },
            ],
          },
          {
            kind: 'examples',
            value: [
              ['text', 'Load the bundled model:'],
              ['examples', 'model = load("kws.tflite")\n'],
            ],
          },
        ],
      }),
      Model: cls('helia_sample.Model', {
        parsed: [
          { kind: 'text', value: 'A loaded model, ready to compile.' },
          {
            kind: 'admonition',
            title: 'Lifecycle',
            value: {
              annotation: 'note',
              description:
                'A model is loaded, compiled and run, in that order.',
            },
          },
        ],
        members: {
          __init__: fn('helia_sample.Model.__init__', {
            module: 'helia_sample',
            parameters: [p('self', null), p('name', name('str'))],
            parsed: [
              {
                kind: 'parameters',
                value: [
                  {
                    name: 'name',
                    annotation: name('str'),
                    description: 'A label for logs.',
                    value: null,
                  },
                ],
              },
            ],
          }),
          compile: fn('helia_sample.Model.compile', {
            module: 'helia_sample',
            parameters: [p('self', null)],
            returns: name('bool'),
            parsed: [
              { kind: 'text', value: 'Compile the model for the target.' },
              {
                kind: 'returns',
                value: [
                  {
                    name: '',
                    annotation: name('bool'),
                    description: 'Whether it compiled.',
                  },
                ],
              },
            ],
          }),
        },
      }),
      io: mod(
        'helia_sample.io',
        {
          save: fn('helia_sample.io.save', {
            parameters: [p('model', name('Model')), p('path', name('str'))],
            parsed: [
              {
                kind: 'text',
                value:
                  'Write a model back to disk. See [load][helia_sample.load].',
              },
            ],
          }),
        },
        [{ kind: 'text', value: 'Reading and writing model files.' }],
      ),
    },
    [{ kind: 'text', value: 'A sample package for the reference generators.' }],
  ),
};
process.stdout.write(JSON.stringify(dump, null, 2) + '\n');
