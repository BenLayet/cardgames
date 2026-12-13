// A crying face over the title of a defeat against the computer, with tears falling from it.
// The title already says who won, so screen readers skip it.
export const CryingFace = () =>
    <div className="crying-face" aria-hidden="true">
        <span className="crying-face-emoji">😭</span>
        <span className="crying-face-tear crying-face-tear-left"/>
        <span className="crying-face-tear crying-face-tear-right"/>
    </div>;
