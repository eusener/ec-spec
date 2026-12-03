export type Tab = 'changes' | 'detail' | 'files' | 'deps'

export type ArtifactStatus = 'done' | 'ready' | 'blocked' | 'skipped' | (string & {})

/** One artifact of a change's schema, as `openspec status --json` tells it. */
export type Artifact = {
  id: string
  status: ArtifactStatus
  requires: string[]
}

/** One line of tasks.md: a heading (`## 1. ...`) or a checkbox. */
export type Task = {
  text: string
  isHeading: boolean
  isDone: boolean
}

/** What REVIEW.md says: the goldfish's questions, answered or still open. */
export type Review = {
  exists: boolean
  open: number
  answered: number
  /** The first open questions, as written. */
  openQuestions: string[]
}

export type Change = {
  name: string
  completedTasks: number
  totalTasks: number
  lastModified: string
  status: string
  schema: string
  root: string
  isPlanningComplete: boolean
  artifacts: Artifact[]
  /** The capabilities its delta specs touch (`specs/<cap>/spec.md`). */
  capabilities: string[]
  hasIntent: boolean
  /** The objective line of INTENT.md, or its title. */
  intent: string
  /** Changes INTENT.md's `depends_on` names. */
  dependsOn: string[]
  review: Review
  tasks: Task[]
  /** The planning files that exist, relative to `root`, in the flow's order. */
  files: string[]
}

/** What openspec said at the last refresh. */
export type Project = {
  isProject: boolean
  root: string
  changes: Change[]
  /** Archived change names, without their date prefix too. */
  archived: string[]
  /** What failed, as the command said it (first line); '' when nothing did. */
  error: string
  /** Why `openspec list` gave no answer: the CLI is missing, or it failed. */
  errorKind: '' | 'missing' | 'failed'
}

/** NORMAL (the prompt has the keys), CODE (the pane has them), INSERT (a field has them). */
export type ModeName = 'normal' | 'code' | 'insert'

/** The change the session last touched, from the tool calls it made. */
export type Activity = {
  change: string
  what: string
  at: number
}

/** What the person chose in the pane. */
export type View = {
  tab: Tab
  /** The change the cursor is on; '' for the first. */
  selected: string
  /** The change whose archive waits for a second press; '' for none. */
  armed: string
  busy: string
  /** The planning file open in the Files tab, relative to the change; '' for the list. */
  file: string
  /** A quick edit of `file` is under way. */
  editing: boolean
  /** The hash of the file on disk when the quick edit began. */
  editBase: string
  /** The last save was refused: the file changed on disk meanwhile. */
  editConflict: boolean
  /** The text the edit field shows: the file's at the start, the typed one after a refusal. */
  draft: string
  /** Per change, the files edited from the pane and not yet reconciled. */
  reconcile: Record<string, string[]>
  /** The key of the row the keyboard cursor is on (CODE); '' for the first. */
  cursor: string
  /** The help (`0`) shows in place of the tab's body. */
  help: boolean
  /** The Changes list shows only names holding this, case ignored; '' for all. */
  filter: string
  /** The filter's field is open. */
  isFiltering: boolean
}

/** The planning file open in the Files tab, as last read from disk. */
export type Doc = {
  change: string
  file: string
  /** The whole text: only drawing cuts it. */
  text: string
  hash: string
}

/** The colors the pane paints with, from the Omarchy theme (neon without one). */
export type PaletteName =
  | 'cyan'
  | 'pink'
  | 'green'
  | 'yellow'
  | 'orange'
  | 'purple'
  | 'red'
  | 'muted'
  | 'ink'
  | 'surface'
  | 'text'

export type Palette = Record<PaletteName, string>

/** What the last look came from: `generation` is '' for the neon fallback. */
export type ThemeInfo = {
  generation: string
  name: string
  isDark: boolean
  palette: Palette
}

declare module 'claude-code' {
  interface PluginState {
    'ec-spec': {
      view: Shaped<View>
      project: Shaped<Project>
      activity: Shaped<Activity>
      doc: Shaped<Doc>
      theme: Shaped<ThemeInfo>
      mode: Shaped<ModeName>
      /** True after [-], `-` or the command closed the pane: a band row offers the way back. */
      closed: Shaped<boolean>
    }
  }
}
