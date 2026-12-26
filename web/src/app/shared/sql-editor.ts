import {
  Component,
  ElementRef,
  OnDestroy,
  afterNextRender,
  effect,
  input,
  output,
  viewChild,
} from '@angular/core';
import { autocompletion } from '@codemirror/autocomplete';
import { PostgreSQL, sql } from '@codemirror/lang-sql';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { Diagnostic, linter, setDiagnostics } from '@codemirror/lint';
import { Compartment, EditorState, Prec } from '@codemirror/state';
import { EditorView, keymap, placeholder } from '@codemirror/view';
import { tags } from '@lezer/highlight';
import { basicSetup } from 'codemirror';
import type { SqlError } from '../core/sql/sql-types';

/** Table name to column names, used for autocomplete. */
export type SchemaMap = Record<string, string[]>;

const theme = EditorView.theme({
  '&': { fontSize: '15px', backgroundColor: 'var(--color-ink-950)', color: '#E8ECF8' },
  '.cm-content': { fontFamily: 'var(--font-mono)', padding: '14px 0', caretColor: '#FFE066' },
  '.cm-gutters': { backgroundColor: 'var(--color-ink-950)', color: '#5F6B91', border: 'none' },
  '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: 'rgba(255,255,255,0.04)' },
  '&.cm-focused .cm-cursor': { borderLeftColor: '#FFE066', borderLeftWidth: '2px' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection': {
    backgroundColor: 'rgba(255, 224, 102, 0.25) !important',
  },
  '.cm-placeholder': { color: '#5F6B91' },
  '.cm-tooltip': { backgroundColor: '#20294A', border: '1px solid #36416B', color: '#E8ECF8' },
  '.cm-tooltip-autocomplete ul li[aria-selected]': { backgroundColor: '#2F4FD8', color: 'white' },
  '.cm-lintRange-error': {
    backgroundImage: 'none',
    textDecoration: 'underline wavy #FF6B78',
    textUnderlineOffset: '4px',
  },
  '.cm-diagnostic-error': { borderLeft: '3px solid #FF6B78' },
});

const highlight = HighlightStyle.define([
  { tag: tags.keyword, color: '#7EA6FF', fontWeight: '600' },
  { tag: [tags.string, tags.special(tags.string)], color: '#FFE066' },
  { tag: tags.number, color: '#FFB86B' },
  { tag: tags.comment, color: '#6F7BA3', fontStyle: 'italic' },
  { tag: [tags.operator, tags.punctuation], color: '#B8C1DE' },
  { tag: tags.typeName, color: '#8FE3C8' },
]);

/** A PostgreSQL editor with highlighting, schema-aware autocomplete and error underlines. */
@Component({
  selector: 'app-sql-editor',
  template: `<div #host class="min-h-40 overflow-hidden rounded-b-xl"></div>`,
})
export class SqlEditor implements OnDestroy {
  /** Initial text. Changing it replaces the editor contents. */
  readonly value = input('');
  readonly schema = input<SchemaMap>({});
  readonly error = input<SqlError | null>(null);
  readonly label = input('SQL editor');
  /** Shown while the editor is empty. */
  readonly hint = input('Write a query, then press Ctrl+Enter');
  /** Show text without letting the learner change it. */
  readonly readOnly = input(false);

  readonly valueChange = output<string>();
  /** Ctrl+Enter or Cmd+Enter. */
  readonly run = output<string>();

  private readonly host = viewChild.required<ElementRef<HTMLDivElement>>('host');
  private view: EditorView | null = null;
  private readonly sqlConfig = new Compartment();

  constructor() {
    afterNextRender(() => this.create());

    effect(() => {
      const text = this.value();
      const view = this.view;
      if (view && text !== view.state.doc.toString()) {
        view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } });
      }
    });

    effect(() => {
      const schema = this.schema();
      this.view?.dispatch({
        effects: this.sqlConfig.reconfigure(
          sql({ dialect: PostgreSQL, schema, upperCaseKeywords: true }),
        ),
      });
    });

    effect(() => {
      const err = this.error();
      const view = this.view;
      if (!view) return;
      view.dispatch(setDiagnostics(view.state, err ? [this.toDiagnostic(err, view.state)] : []));
    });
  }

  focus(): void {
    this.view?.focus();
  }

  /** Inserts text at the cursor, e.g. a column name clicked in the schema browser. */
  insert(text: string): void {
    const view = this.view;
    if (!view) return;
    const { from, to } = view.state.selection.main;
    view.dispatch({
      changes: { from, to, insert: text },
      selection: { anchor: from + text.length },
    });
    view.focus();
  }

  ngOnDestroy(): void {
    this.view?.destroy();
  }

  private create(): void {
    const runKey = Prec.highest(
      keymap.of([
        {
          key: 'Mod-Enter',
          run: (v) => {
            this.run.emit(v.state.doc.toString());
            return true;
          },
        },
      ]),
    );
    this.view = new EditorView({
      parent: this.host().nativeElement,
      state: EditorState.create({
        doc: this.value(),
        extensions: [
          runKey,
          basicSetup,
          this.sqlConfig.of(
            sql({ dialect: PostgreSQL, schema: this.schema(), upperCaseKeywords: true }),
          ),
          autocompletion({ activateOnTyping: true }),
          linter(null),
          syntaxHighlighting(highlight),
          theme,
          placeholder(this.hint()),
          EditorView.contentAttributes.of({ 'aria-label': this.label() }),
          EditorState.readOnly.of(this.readOnly()),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) this.valueChange.emit(u.state.doc.toString());
          }),
        ],
      }),
    });
  }

  private toDiagnostic(err: SqlError, state: EditorState): Diagnostic {
    const len = state.doc.length;
    if (!err.position) {
      return { from: 0, to: len, severity: 'error', message: err.message };
    }
    const from = Math.min(err.position - 1, Math.max(len - 1, 0));
    const word = state.wordAt(from);
    return {
      from,
      to: word ? word.to : Math.min(from + 1, len),
      severity: 'error',
      message: err.message,
    };
  }
}
