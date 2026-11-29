export type Tab = 'changes' | 'detail' | 'deps'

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
}

/** What openspec said at the last refresh. */
export type Project = {
  isProject: boolean
  root: string
  changes: Change[]
  /** Archived change names, without their date prefix too. */
  archived: string[]
  error: string
}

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
    'spec': {
      view: Shaped<View>
      project: Shaped<Project>
      activity: Shaped<Activity>
      theme: Shaped<ThemeInfo>
    }
  }
}
