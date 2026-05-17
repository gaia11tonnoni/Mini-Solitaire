class Card {
    constructor(suit, value) {
        this.suit = suit;
        this.value = value;
        this.faceUp = false;
        this.color = (suit === 'hearts' || suit === 'diamonds') ? 'red' : 'black';
    }

    getSymbol() {
        switch(this.suit) {
            case "hearts": return "♥";
            case "diamonds": return "♦";
            case "spades": return "♠";
            case "clubs": return "♣";
        }
    }

    getDisplayValue() {
        return this.value;
    }
}

class Deck {
    constructor() {
        this.cards = [];

        const suits = [
            "hearts",
            "diamonds",
            "spades",
            "clubs"
        ];

        for (let suit of suits) {
            for (let v = 1; v <= 10; v++) {
                this.cards.push(new Card(suit, v));
            }
        }
    }
 
    shuffle() {
        for (let i = this.cards.length-1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i+1));
            [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
        }
    }
}

let stock = [];
let waste = [];

let foundations = {
    hearts: [],
    diamonds: [],
    spades: [],
    clubs: [],
};

let tableau = [[],[],[],[],[],[]];

let draggedData = null;

// start game
function startGame() {
    const deck = new Deck();
    deck.shuffle();

    tableau = [[],[],[],[],[],[]];

    let index = 0;

    for(let col = 0; col < tableau.length; col++) {
        for (let row = 0; row <= col; row++) {
            const card = deck.cards[index++];

            if (row === col) {
                card.faceUp = true;
            }

            tableau[col].push(card);
        }
    }

    stock = deck.cards.slice(index);

    stock.forEach(card => {
        card.faceUp = false;
    });

    waste = [];

    foundations = {
        hearts: [],
        diamonds: [],
        spades: [],
        clubs: [],
    };

    render();
}

// render
function render() {
    renderStock();
    renderWaste();
    renderFoundations();
    renderTableau();
    checkWin();
}

// stock
function renderStock() {
    const stockEl = document.getElementById("stock");
    stockEl.innerHTML = "";

    if (stock.length > 0) {
        const back = document.createElement("div");
        back.className = "card";

        const img = document.createElement("img");
        img.src = "cards/back.png";
        img.className = "card-image";

        back.appendChild(img);
        stockEl.appendChild(back);
    }
    stockEl.onclick = drawStock;
}

function drawStock() {
    if (stock.length > 0) {
        const card = stock.pop();
        card.faceUp = true;
        waste.push(card);
        render();
        return;
    }

    if (waste.length > 0) {
        stock = waste.reverse().slice();

        stock.forEach(card => {
            card.faceUp = false;
        });

        waste = [];
        render();
    }
}

// waste
function renderWaste() {
    const wasteEl = document.getElementById("waste");
    wasteEl.innerHTML = "";

    if (waste.length === 0) return;

    const card = waste[waste.length - 1];
    const cardEl = createCardElement(card);

    cardEl.style.top = "0px";

    setupDrag(cardEl, {
        type: "waste"
    });

    wasteEl.appendChild(cardEl);
}

// foundations
function renderFoundations() {
    document.querySelectorAll(".foundation").forEach(foundationEl => {
        const suit = foundationEl.dataset.suit;

        foundationEl.innerHTML = `<div class="foundation-label">${getSuitSymbol(suit)}</div>`;

        const pile = foundations[suit];

        if (pile.length > 0) {
            const topCard = pile[pile.length - 1];
            const cardEl = createCardElement(topCard);
            cardEl.style.top = "0px";
            foundationEl.appendChild(cardEl);
        }

        foundationEl.ondragover = e => e.preventDefault();

        foundationEl.ondrop = () => {
            if (!draggedData) return;
            moveToFoundation(suit);
        };
    });
}

// tableau
function renderTableau() {
    const tableauEl = document.getElementById("tableau");
    tableauEl.innerHTML = "";

    tableau.forEach((column, colIndex) => {
        const colEl = document.createElement("div");
        colEl.className = "column";

        column.forEach((card, cardIndex) => {
            const cardEl = createCardElement(card);
            cardEl.style.top = `${cardIndex*30}px`;

            if (card.faceUp) {
                setupDrag(cardEl, {
                    type: "tableau",
                    colIndex,
                    cardIndex
                });
            }

            colEl.appendChild(cardEl);
        });

        colEl.ondragover = e => e.preventDefault();
        colEl.ondrop = () => {
            if (!draggedData) return;
            moveToTableau(colIndex);
        };
        tableauEl.appendChild(colEl);
    });
}

// create card
function createCardElement(card) {
    const div = document.createElement("div");
    div.className = "card";

    const img = document.createElement("img");

    if (card.faceUp) {
        img.src = `cards/${card.suit}_${card.value}.png`;
    } else {
        img.src = "cards/back.png";
    }

    img.className = "card-image";
    div.appendChild(img);
    
    return div;
}

// drag
function setupDrag(element, data) {
    //desktop drag
    element.draggable = true;

    element.ondragstart = () => {
        draggedData = data;
    };

    //touch support
    let clone = null;

    element.addEventListener("touchstart", (e) => {
        draggedData = data;

        clone = element.cloneNode(true);
        clone.style.position = "fixed";
        clone.style.pointerEvents = "none";
        clone.style.zIndex = "9999";
        clone.style.width = `${element.offsetWidth}px`;
        clone.style.height = `${element.offsetHeight}px`;
        clone.style.opacity = "0.8";

        document.body.appendChild(clone);
        moveClone(e.touches[0]);
    });

    element.addEventListener("touchmove", (e) => {
        e.preventDefault();

        if (clone) {
            moveClone(e.touches[0]);
        }
    }, { passive: false });

    element.addEventListener("touchend", (e) => {
        if (clone) {
            clone.remove();
            clone = null;
        }

        const touch = e.changedTouches[0];

        const dropTarget = document.elementFromPoint(
            touch.clientX,
            touch.clientY
        );

        if (!dropTarget) return;

        const foundation =dropTarget.closest(".foundation");
        if (foundation) {
            moveToFoundation(foundation.dataset.suit);
            draggedData = null;
            return;
        }

        const column = dropTarget.closest(".column");
        if (column) {
            const columns = [...document.querySelectorAll(".column")];
            const targetCol = columns.indexOf(column);

            if (targetCol !== -1) {
                moveToTableau(targetCol);
            }
        }
        draggedData = null;
    });

    function moveClone(touch) {
        clone.style.left = `${touch.clientX - element.offsetWidth / 2}px`;
        clone.style.top = `${touch.clientY - element.offsetHeight / 2}px`;
    }
}

// move to foundation
function moveToFoundation(suit) {
    let card;
    if (draggedData.type === "waste") {
        card = waste[waste.length - 1];
    } else {
        card = tableau[draggedData.colIndex][draggedData.cardIndex];
    }

    const foundationPile = foundations[suit];

    if(!canPlaceOnFoundation(card, foundationPile)) return;

    if (draggedData.type === "waste") {
        waste.pop();
    } else {
        tableau[draggedData.colIndex].pop();
        flipTopCard(draggedData.colIndex);
    }

    foundationPile.push(card);
    render();
}

// move to tableau
function moveToTableau(targetCol) {
    let movingCards = [];

    if (draggedData.type === "waste") {
        movingCards = [waste[waste.length-1]];
    } else {
        movingCards = tableau[draggedData.colIndex].slice(draggedData.cardIndex);
    }

    const firstCard = movingCards[0];
    const targetPile = tableau[targetCol];

    if (!canPlaceOnTableau(firstCard, targetPile)) {
        return;
    }

    if (draggedData.type === "waste") {
        waste.pop();
    } else {
        tableau[draggedData.colIndex] = tableau[draggedData.colIndex].slice(0, draggedData.cardIndex);
    
        flipTopCard(draggedData.colIndex);
    }

    targetPile.push(...movingCards);

    render();
}

// rules
function canPlaceOnFoundation(card, foundationPile) {
    if (foundationPile.length === 0) {
        return card.value === 1;
    }

    const top = foundationPile[foundationPile.length-1];

    return (top.suit === card.suit && card.value === top.value+1);
}

function canPlaceOnTableau(card, pile) {
    if (pile.length === 0) {
        return card.value === 10;
    }

    const top = pile[pile.length-1];

    return (top.faceUp && top.color !== card.color && card.value === top.value-1);
}

// helpers
function flipTopCard(colIndex) {
    const pile = tableau[colIndex];

    if (pile.length > 0) {
        pile[pile.length-1].faceUp = true;
    }
}

function getSuitSymbol(suit) {
    switch(suit) {
        case "hearts": return "♥";
        case "diamonds": return "♦";
        case "spades": return "♠";
        case "clubs": return "♣";
    }
}

function checkWin() {
    const total = 
        foundations.hearts.length + 
        foundations.diamonds.length + 
        foundations.spades.length +
        foundations.clubs.length;
    
    if (total === 40) {
        document.getElementById("winScreen").classList.remove("hidden");
    }
}

document.getElementById("restartBtn").onclick = () => {
    document.getElementById("winScreen").classList.add("hidden");
    startGame();
};

document.getElementById("startBtn").onclick = () => {
    document.getElementById("startScreen").style.display = "none";

    startGame();
};