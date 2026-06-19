let cartCounter = 0;

const cartBtns = document.querySelectorAll(".fa-cart-plus");
const bagIcon = document.querySelector(".bag");

cartBtns.forEach(btn => {

    btn.addEventListener("click", function(e){

        e.preventDefault();

        cartCounter++;

        bagIcon.setAttribute(
            "data-count",
            cartCounter
        );

        alert("Product Added To Cart");
    });

});


const hearts = document.querySelectorAll(".fa-heart");

hearts.forEach(heart => {

    heart.addEventListener("click", function(){

        this.classList.toggle("liked");

        if(this.classList.contains("liked")){
            this.style.color = "red";
        }else{
            this.style.color = "";
        }

    });

});


const subscribeBtn =
document.querySelector(".subscribe");

subscribeBtn.addEventListener("click",function(e){

    e.preventDefault();

    const email =
    document.querySelector(".send-email input").value;

    if(email === ""){
        alert("Please Enter Your Email");
    }
    else{
        alert("Thank You For Subscribing");
    }

});





const cards =
document.querySelectorAll(".card");

window.addEventListener("scroll",()=>{

    cards.forEach(card=>{

        let top =
        card.getBoundingClientRect().top;

        if(top < window.innerHeight-100){

            card.style.opacity="1";
            card.style.transform="translateY(0)";

        }

    });

});



const header =
document.querySelector(".header-area");

window.addEventListener("scroll",()=>{

    if(window.scrollY > 100){

        header.style.background =
        "#ffffff";

        header.style.boxShadow =
        "0 0 10px rgba(0,0,0,.2)";

    }

    else{

        header.style.background = "";
        header.style.boxShadow = "";

    }

});





