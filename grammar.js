/**
 * @file HOLO template grammar for tree-sitter
 * @license MIT
 *
 * HOLO is the template language of the Hologram framework. It is HTML-like,
 * with `{...}` expressions (Elixir), `{%if ...}` / `{%for ...}` / `{%raw}`
 * block directives, capitalized component tags (`<Foo.Bar>`), and `$event`
 * attributes. This grammar is intentionally "flat" (it does not require start
 * and end tags to match) so that it stays robust while a template is being
 * edited.
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

module.exports = grammar({
  name: 'holo',

  extras: $ => [/\s+/],

  rules: {
    document: $ => repeat($._node),

    _node: $ => choice(
      $.comment,
      $.doctype,
      $.escape,
      $.raw_block,
      $.if_block,
      $.else_directive,
      $.if_end,
      $.for_block,
      $.for_end,
      $.expression,
      $.script_element,
      $.style_element,
      $.start_tag,
      $.end_tag,
      $.entity,
      $.text,
    ),

    // ---------------------------------------------------------------- comments
    comment: _ => token(seq(
      '<!--',
      repeat(choice(/[^-]/, /-[^-]/, /--[^>]/)),
      '-->',
    )),

    doctype: $ => seq(
      '<!',
      alias(token.immediate(/[Dd][Oo][Cc][Tt][Yy][Pp][Ee]/), $.doctype_keyword),
      /[^>]*/,
      '>',
    ),

    // ------------------------------------------------------------------- tags
    // A single rule covers both opening and self-closing tags, for plain HTML
    // elements and capitalized components. highlights.scm tells them apart by
    // looking at `tag_name` vs `component_name`.
    start_tag: $ => seq(
      '<',
      choice($.tag_name, $.component_name),
      repeat($._attribute),
      choice('>', '/>'),
    ),

    end_tag: $ => seq(
      '</',
      choice($.tag_name, $.component_name),
      '>',
    ),

    tag_name: _ => /[a-z][a-z0-9-]*/,

    component_name: _ => /[A-Z][a-zA-Z0-9]*(\.[A-Z][a-zA-Z0-9]*)*/,

    // ----------------------------------------------------- script / style
    // These need their bodies treated as raw text (CSS / JS), not parsed as
    // HOLO, so they are real container nodes. `{...}` expressions are still
    // recognized inside them.
    script_element: $ => seq(
      alias($._script_start, $.start_tag),
      repeat(choice($.expression, $.raw_text)),
      alias($._script_end, $.end_tag),
    ),

    style_element: $ => seq(
      alias($._style_start, $.start_tag),
      repeat(choice($.expression, $.raw_text)),
      alias($._style_end, $.end_tag),
    ),

    _script_start: $ => seq('<', alias('script', $.tag_name), repeat($._attribute), '>'),
    _script_end: $ => seq('</', alias('script', $.tag_name), '>'),
    _style_start: $ => seq('<', alias('style', $.tag_name), repeat($._attribute), '>'),
    _style_end: $ => seq('</', alias('style', $.tag_name), '>'),

    // Raw text stops before a `{` expression or a `<` (e.g. the closing tag).
    raw_text: _ => token(prec(-1, /([^<{]|<[^/]|\{[^{%])+/)),

    // ------------------------------------------------------------- attributes
    _attribute: $ => choice(
      $.event_attribute,
      $.expression,
      $.attribute,
    ),

    attribute: $ => seq(
      $.attribute_name,
      optional(seq('=', $._attribute_rhs)),
    ),

    event_attribute: $ => seq(
      '$',
      alias(token.immediate(/[a-zA-Z][a-zA-Z0-9_]*/), $.event_name),
      optional(seq('=', $._attribute_rhs)),
    ),

    _attribute_rhs: $ => choice(
      $.quoted_attribute_value,
      $.expression,
      $.attribute_value,
    ),

    attribute_name: _ => /[a-zA-Z_:][a-zA-Z0-9_.:-]*/,

    attribute_value: _ => /[^<>"'=\s{}]+/,

    quoted_attribute_value: $ => choice(
      seq('"', repeat(choice($.expression, $.escape, alias(/[^"{\\]+/, $.attribute_value))), '"'),
      seq("'", repeat(choice($.expression, $.escape, alias(/[^'{\\]+/, $.attribute_value))), "'"),
    ),

    // ------------------------------------------------------------ expressions
    // `{ ... }` containing Elixir. The inner `expression_content` node is what
    // injections.scm targets. Nested braces (maps, tuples) are balanced here so
    // the matching `}` is found correctly.
    expression: $ => seq('{', optional($.expression_content), '}'),

    expression_content: $ => repeat1(choice(
      /[^{}]+/,
      seq('{', optional($.expression_content), '}'),
    )),

    // ----------------------------------------------------- block directives
    if_block: $ => seq(
      alias('{%if', $.directive_start),
      optional($.expression_content),
      alias('}', $.directive_end),
    ),

    for_block: $ => seq(
      alias('{%for', $.directive_start),
      optional($.expression_content),
      alias('}', $.directive_end),
    ),

    else_directive: _ => '{%else}',
    if_end: _ => '{/if}',
    for_end: _ => '{/for}',

    raw_block: $ => seq(
      alias('{%raw}', $.directive_start),
      optional($.raw_directive_text),
      alias('{/raw}', $.directive_end),
    ),

    // Everything until `{/raw}`. Stops before a `{` that begins a directive.
    raw_directive_text: _ => token(prec(-1, /([^{]|\{[^/])+/)),

    // --------------------------------------------------------------- atoms
    escape: _ => /\\[{}#$]/,

    entity: _ => /&(#([xX][0-9a-fA-F]{1,6}|[0-9]{1,5})|[A-Za-z]{1,30});?/,

    text: _ => /[^<>{}\\&\s]+/,
  },
});
